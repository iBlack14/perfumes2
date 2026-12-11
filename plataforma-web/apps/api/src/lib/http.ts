import type { Context, MiddlewareHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ZodType } from "zod";
import type { Database } from "@atelier/db";
import type { SessionUser } from "@atelier/shared";
import { getDb } from "@atelier/db";

export type AppEnv = {
  Variables: {
    user: SessionUser;
    db: Database;
  };
};

export async function withDb(c: Context<AppEnv>, next: () => Promise<void>) {
  if (!c.get("db")) c.set("db", await getDb());
  await next();
}

export function getDbFrom(c: Context<AppEnv>): Database {
  return c.get("db");
}

export async function parseJson<T>(c: Context<AppEnv>, schema: ZodType<T>): Promise<T> {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    throw new HTTPException(400, { message: "El cuerpo debe ser JSON valido" });
  }
  return schema.parse(body);
}

export function parseQuery<T>(c: Context<AppEnv>, schema: ZodType<T>): T {
  return schema.parse(c.req.query());
}

export function clientIp(c: Context): string {
  const forwarded = c.req.header("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return c.req.header("x-real-ip") || "local";
}

export function requireAuth(): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    if (!c.get("user")) throw new HTTPException(401, { message: "Sesion no valida" });
    await next();
  };
}

export function requireRole(...roles: SessionUser["role"][]): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const user = c.get("user");
    if (!user) throw new HTTPException(401, { message: "Sesion no valida" });
    if (!roles.includes(user.role)) throw new HTTPException(403, { message: "No tienes permisos para esta accion" });
    await next();
  };
}

export function assertFound<T>(value: T | undefined | null, message = "Recurso no encontrado"): T {
  if (value === undefined || value === null) throw new HTTPException(404, { message });
  return value;
}
