import { randomBytes } from "node:crypto";
import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { HTTPException } from "hono/http-exception";
import { and, eq, gt, isNull, lt } from "drizzle-orm";
import { passwordResets, sessions, users } from "@atelier/db";
import {
  changePasswordInputSchema,
  forgotPasswordInputSchema,
  loginInputSchema,
  resetPasswordInputSchema,
} from "@atelier/shared";
import { env, isProduction, sessionCookie, sessionDays } from "../env";
import {
  createSession,
  destroyAllSessions,
  destroySession,
  hashPassword,
  hashToken,
  loadSession,
  verifyPassword,
} from "../lib/auth";
import { writeAudit } from "../lib/audit";
import { clientIp, getDbFrom, parseJson, requireAuth } from "../lib/http";
import { rateLimit } from "../lib/rate-limit";
import { sendMail } from "../lib/mailer";
import type { AppEnv } from "../lib/http";

export const authRoutes = new Hono<AppEnv>();

function setSessionCookie(c: Parameters<typeof setCookie>[0], token: string, expiresAt: Date) {
  setCookie(c, sessionCookie, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "Lax",
    path: "/",
    maxAge: Math.floor((expiresAt.getTime() - Date.now()) / 1000) || sessionDays * 86400,
  });
}

authRoutes.post("/login", async (c) => {
  const ip = clientIp(c);
  const ipLimit = rateLimit(`login-ip:${ip}`, 12, 15 * 60 * 1000);
  if (!ipLimit.allowed) {
    c.header("Retry-After", String(ipLimit.retryAfter));
    throw new HTTPException(429, { message: "Demasiados intentos. Espera unos minutos." });
  }

  const input = await parseJson(c, loginInputSchema);
  const emailLimit = rateLimit(`login-email:${input.email}`, 6, 15 * 60 * 1000);
  if (!emailLimit.allowed) {
    c.header("Retry-After", String(emailLimit.retryAfter));
    throw new HTTPException(429, { message: "Demasiados intentos. Espera unos minutos." });
  }

  const db = getDbFrom(c);
  const [user] = await db.select().from(users).where(eq(users.email, input.email)).limit(1);
  const valid = user ? await verifyPassword(input.password, user.passwordHash) : false;

  if (!user || !valid || !user.active) {
    await writeAudit(db, {
      userId: user?.id ?? null,
      action: "login_failed",
      entity: "auth",
      entityId: input.email,
      ip,
    });
    throw new HTTPException(401, { message: "Correo o contrasena incorrectos" });
  }

  await db.delete(sessions).where(and(eq(sessions.userId, user.id), lt(sessions.expiresAt, new Date())));
  const { token, expiresAt } = await createSession(
    db,
    user.id,
    ip,
    c.req.header("user-agent") ?? "",
  );
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  setSessionCookie(c, token, expiresAt);

  await writeAudit(db, {
    userId: user.id,
    action: "login",
    entity: "auth",
    entityId: user.id,
    ip,
  });

  return c.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

authRoutes.post("/logout", async (c) => {
  const token = getCookie(c, sessionCookie);
  const db = getDbFrom(c);
  if (token) {
    const user = await loadSession(db, token);
    await destroySession(db, token);
    if (user) {
      await writeAudit(db, {
        userId: user.id,
        action: "logout",
        entity: "auth",
        entityId: user.id,
        ip: clientIp(c),
      });
    }
  }
  deleteCookie(c, sessionCookie, { path: "/" });
  return c.json({ ok: true });
});

authRoutes.get("/me", requireAuth(), async (c) => {
  return c.json({ user: c.get("user") });
});

authRoutes.post("/change-password", requireAuth(), async (c) => {
  const user = c.get("user");
  const input = await parseJson(c, changePasswordInputSchema);
  const db = getDbFrom(c);
  const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  if (!row) throw new HTTPException(404, { message: "Usuario no encontrado" });
  if (!(await verifyPassword(input.currentPassword, row.passwordHash))) {
    throw new HTTPException(400, { message: "La contrasena actual no es correcta" });
  }

  await db.update(users).set({ passwordHash: await hashPassword(input.newPassword) }).where(eq(users.id, user.id));
  await destroyAllSessions(db, user.id);
  const { token, expiresAt } = await createSession(
    db,
    user.id,
    clientIp(c),
    c.req.header("user-agent") ?? "",
  );
  setSessionCookie(c, token, expiresAt);
  await writeAudit(db, {
    userId: user.id,
    action: "change_password",
    entity: "user",
    entityId: user.id,
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});

authRoutes.post("/forgot-password", async (c) => {
  const ip = clientIp(c);
  const limit = rateLimit(`forgot:${ip}`, 5, 30 * 60 * 1000);
  if (!limit.allowed) {
    c.header("Retry-After", String(limit.retryAfter));
    throw new HTTPException(429, { message: "Demasiadas solicitudes. Intenta mas tarde." });
  }

  const input = await parseJson(c, forgotPasswordInputSchema);
  const db = getDbFrom(c);
  const [user] = await db.select().from(users).where(eq(users.email, input.email)).limit(1);

  if (user && user.active) {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await db.insert(passwordResets).values({
      id: hashToken(token),
      userId: user.id,
      expiresAt,
    });
    const link = `${env.ADMIN_ORIGIN}/restablecer?token=${encodeURIComponent(token)}`;
    try {
      await sendMail({
        to: user.email,
        subject: "Recupera el acceso a tu panel",
        text: `Hola ${user.name},\n\nRecibimos una solicitud para restablecer tu contrasena.\nAbre este enlace (vence en 30 minutos):\n${link}\n\nSi no fuiste tu, ignora este mensaje.`,
      });
    } catch (error) {
      console.error("[auth] no se pudo enviar el correo de recuperacion", error);
    }
  }

  return c.json({
    ok: true,
    message: "Si el correo existe, recibiras un enlace de recuperacion.",
  });
});

authRoutes.post("/reset-password", async (c) => {
  const ip = clientIp(c);
  const limit = rateLimit(`reset:${ip}`, 8, 30 * 60 * 1000);
  if (!limit.allowed) {
    c.header("Retry-After", String(limit.retryAfter));
    throw new HTTPException(429, { message: "Demasiados intentos. Intenta mas tarde." });
  }

  const input = await parseJson(c, resetPasswordInputSchema);
  const db = getDbFrom(c);
  const tokenId = hashToken(input.token);
  const [reset] = await db
    .select()
    .from(passwordResets)
    .where(
      and(
        eq(passwordResets.id, tokenId),
        isNull(passwordResets.usedAt),
        gt(passwordResets.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!reset) throw new HTTPException(400, { message: "El enlace es invalido o ha vencido" });

  await db.update(users).set({ passwordHash: await hashPassword(input.password) }).where(eq(users.id, reset.userId));
  await db.update(passwordResets).set({ usedAt: new Date() }).where(eq(passwordResets.id, reset.id));
  await destroyAllSessions(db, reset.userId);
  await writeAudit(db, {
    userId: reset.userId,
    action: "reset_password",
    entity: "user",
    entityId: reset.userId,
    ip,
  });

  return c.json({ ok: true });
});
