import { mkdirSync } from "node:fs";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { getCookie } from "hono/cookie";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { logger } from "hono/logger";
import { ZodError } from "zod";
import { sql } from "drizzle-orm";
import {
  closeDb,
  loadEnv,
  migrateDatabase,
  uploadsDir,
} from "@atelier/db";
import { allowedOrigins, env, isProduction, sessionCookie } from "./env";
import type { AppEnv } from "./lib/http";
import { withDb } from "./lib/http";
import { loadSession } from "./lib/auth";
import { publicRoutes } from "./routes/public";
import { authRoutes } from "./routes/auth";
import { adminCatalogRoutes } from "./routes/admin/catalog";
import { adminContentRoutes } from "./routes/admin/content";
import { adminOperationsRoutes } from "./routes/admin/operations";
import { adminMediaRoutes } from "./routes/admin/media";
import { adminUserRoutes } from "./routes/admin/users";
import { adminInsightRoutes } from "./routes/admin/insights";

loadEnv();

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export const app = new Hono<AppEnv>();

app.use("*", logger());
app.use("*", async (c, next) => {
  await next();
  c.header("X-Content-Type-Options", "nosniff");
  c.header("X-Frame-Options", "DENY");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  c.header("Cross-Origin-Resource-Policy", "cross-origin");
  c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (isProduction) {
    c.header("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
});

app.use(
  "*",
  cors({
    origin: (origin) => (origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0] ?? ""),
    credentials: true,
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    maxAge: 86400,
  }),
);

/**
 * Defensa CSRF adicional: si la peticion muta estado y trae Origin, debe ser
 * uno de los origenes permitidos. Sin Origin (curl, server-to-server) se
 * permite, pero la sesion sigue siendo una cookie httpOnly SameSite=Lax.
 */
app.use("*", async (c, next) => {
  if (!SAFE_METHODS.has(c.req.method)) {
    const origin = c.req.header("origin");
    if (origin && !allowedOrigins.includes(origin)) {
      throw new HTTPException(403, { message: "Origen no permitido" });
    }
  }
  await next();
});

app.use(
  "*",
  bodyLimit({
    maxSize: 15 * 1024 * 1024,
    onError: () => {
      throw new HTTPException(413, { message: "La solicitud es demasiado grande" });
    },
  }),
);

app.use("*", withDb);

app.use("*", async (c, next) => {
  const token = getCookie(c, sessionCookie);
  if (token) {
    try {
      const user = await loadSession(c.get("db"), token);
      if (user) c.set("user", user);
    } catch (error) {
      console.error("[session] no se pudo validar la sesion", error);
    }
  }
  await next();
});

app.get("/api/health", async (c) => {
  let ok = false;
  try {
    const result = (await c.get("db").execute(sql`select 1 as ok`)) as unknown;
    const rows = (Array.isArray(result) ? result : (result as { rows?: unknown[] }).rows) ?? [];
    ok = Number((rows[0] as { ok?: number } | undefined)?.ok) === 1;
  } catch (error) {
    console.error("[api] healthcheck fallo", error);
  }
  return c.json({
    ok,
    mode: process.env.DATABASE_URL?.trim() ? "postgres" : "pglite",
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.route("/api", publicRoutes);
app.route("/api/auth", authRoutes);
app.route("/api/admin/catalog", adminCatalogRoutes);
app.route("/api/admin/content", adminContentRoutes);
app.route("/api/admin/media", adminMediaRoutes);
app.route("/api/admin/users", adminUserRoutes);
app.route("/api/admin", adminOperationsRoutes);
app.route("/api/admin", adminInsightRoutes);

app.get(
  "/uploads/*",
  serveStatic({
    root: uploadsDir,
    rewriteRequestPath: (path) => path.replace(/^\/uploads/, ""),
  }),
);

app.notFound((c) => {
  if (c.req.path.startsWith("/api")) {
    return c.json({ error: "Ruta no encontrada", path: c.req.path }, 404);
  }
  return c.text("No encontrado", 404);
});

app.onError((error, c) => {
  if (error instanceof ZodError) {
    const issues = error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    return c.json(
      {
        error: "Datos invalidos",
        message: issues[0]?.message ?? "Revisa los campos enviados",
        issues,
      },
      422,
    );
  }

  if (error instanceof HTTPException) {
    return c.json({ error: error.message || "Error", message: error.message }, error.status);
  }

  console.error(`[api] ${c.req.method} ${c.req.path}`, error);
  return c.json(
    {
      error: "Error interno",
      message: isProduction
        ? "Ocurrio un error inesperado. Intenta nuevamente."
        : error instanceof Error
          ? error.message
          : String(error),
    },
    500,
  );
});

async function main() {
  mkdirSync(uploadsDir, { recursive: true });
  const mode = await migrateDatabase();
  console.log(`[api] base de datos lista (${mode})`);

  const server = serve(
    {
      fetch: app.fetch,
      port: env.API_PORT,
      hostname: env.API_HOST,
    },
    (info) => {
      console.log(`[api] escuchando en http://${env.API_HOST}:${info.port}`);
      console.log(`[api] origenes permitidos: ${allowedOrigins.join(", ")}`);
    },
  );

  const shutdown = async (signal: string) => {
    console.log(`[api] ${signal} recibido, cerrando...`);
    server.close();
    await closeDb().catch(() => {});
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("unhandledRejection", (reason) => {
    console.error("[api] promesa no manejada", reason);
  });
}

if (process.env.API_NO_LISTEN !== "1") {
  main().catch(async (error) => {
    console.error("[api] no se pudo iniciar", error);
    await closeDb().catch(() => {});
    process.exit(1);
  });
}
