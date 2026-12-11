import { randomUUID } from "node:crypto";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import { and, asc, eq, sql } from "drizzle-orm";
import type { Database } from "@atelier/db";
import { sessions, users } from "@atelier/db";
import { userRoleSchema, type UserRole } from "@atelier/shared";
import type { AppEnv } from "../../lib/http";
import { assertFound, clientIp, parseJson, requireRole } from "../../lib/http";
import { destroyAllSessions, hashPassword } from "../../lib/auth";
import { writeAudit } from "../../lib/audit";

export const adminUserRoutes = new Hono<AppEnv>();

adminUserRoutes.use("*", requireRole("owner", "admin"));

const rank: Record<UserRole, number> = { owner: 4, admin: 3, editor: 2, viewer: 1 };

const createUserSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(10).max(200),
  role: userRoleSchema.default("editor"),
  active: z.boolean().default(true),
});

const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
  role: userRoleSchema.optional(),
  active: z.boolean().optional(),
  password: z.string().min(10).max(200).optional(),
});

function assertCanManageRole(actorRole: UserRole, targetRole: UserRole) {
  if (actorRole === "owner") return;
  if (rank[targetRole] >= rank.admin) {
    throw new HTTPException(403, { message: "Solo el propietario puede gestionar administradores" });
  }
}

async function countOwners(db: Database): Promise<number> {
  const [row] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(users)
    .where(and(eq(users.role, "owner"), eq(users.active, true)));
  return Number(row?.total ?? 0);
}

adminUserRoutes.get("/", async (c) => {
  const db = c.get("db");
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      active: users.active,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(asc(users.createdAt));

  const sessionsCount = await db
    .select({ userId: sessions.userId, total: sql<number>`count(*)::int` })
    .from(sessions)
    .groupBy(sessions.userId);
  const sessionMap = new Map(sessionsCount.map((row) => [row.userId, Number(row.total)]));

  return c.json({
    users: rows.map((row) => ({
      ...row,
      lastLoginAt: row.lastLoginAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
      activeSessions: sessionMap.get(row.id) ?? 0,
    })),
  });
});

adminUserRoutes.post("/", async (c) => {
  const db = c.get("db");
  const actor = c.get("user");
  const input = await parseJson(c, createUserSchema);
  assertCanManageRole(actor.role, input.role);

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1);
  if (existing) throw new HTTPException(409, { message: "Ese correo ya esta registrado" });

  const [created] = await db
    .insert(users)
    .values({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      role: input.role,
      active: input.active,
    })
    .returning({ id: users.id });

  await writeAudit(db, {
    userId: actor.id,
    action: "create",
    entity: "user",
    entityId: created?.id ?? "",
    meta: { email: input.email, role: input.role },
    ip: clientIp(c),
  });

  return c.json({ id: created?.id }, 201);
});

adminUserRoutes.put("/:id", async (c) => {
  const db = c.get("db");
  const actor = c.get("user");
  const id = z.string().uuid().parse(c.req.param("id"));
  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  assertFound(target, "Usuario no encontrado");

  const input = await parseJson(c, updateUserSchema);
  if (input.role) assertCanManageRole(actor.role, input.role);
  assertCanManageRole(actor.role, target.role);

  if (target.role === "owner" && ((input.role && input.role !== "owner") || input.active === false)) {
    if ((await countOwners(db)) <= 1) {
      throw new HTTPException(409, { message: "Debe existir al menos un propietario activo" });
    }
  }

  if (input.email && input.email !== target.email) {
    const [clash] = await db.select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1);
    if (clash) throw new HTTPException(409, { message: "Ese correo ya esta registrado" });
  }

  await db
    .update(users)
    .set({
      ...(input.name ? { name: input.name } : {}),
      ...(input.email ? { email: input.email } : {}),
      ...(input.role ? { role: input.role } : {}),
      ...(typeof input.active === "boolean" ? { active: input.active } : {}),
      ...(input.password ? { passwordHash: await hashPassword(input.password) } : {}),
    })
    .where(eq(users.id, id));

  if (input.password || input.active === false) await destroyAllSessions(db, id);

  await writeAudit(db, {
    userId: actor.id,
    action: "update",
    entity: "user",
    entityId: id,
    meta: {
      email: input.email ?? target.email,
      role: input.role ?? target.role,
      passwordChanged: Boolean(input.password),
      active: input.active ?? target.active,
    },
    ip: clientIp(c),
  });

  return c.json({ ok: true });
});

adminUserRoutes.post("/:id/reset-password", async (c) => {
  const db = c.get("db");
  const actor = c.get("user");
  const id = z.string().uuid().parse(c.req.param("id"));
  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  assertFound(target, "Usuario no encontrado");
  assertCanManageRole(actor.role, target.role);

  const input = await parseJson(
    c,
    z.object({ password: z.string().min(10).max(200).optional() }),
  );
  const generated = !input.password;
  const password = input.password ?? `Fg-${randomUUID().slice(0, 8)}-${randomUUID().slice(0, 4)}`;

  await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, id));
  await destroyAllSessions(db, id);

  await writeAudit(db, {
    userId: actor.id,
    action: "reset_password",
    entity: "user",
    entityId: id,
    meta: { email: target.email },
    ip: clientIp(c),
  });

  return c.json({ ok: true, password: generated ? password : undefined });
});

adminUserRoutes.delete("/:id", async (c) => {
  const db = c.get("db");
  const actor = c.get("user");
  const id = z.string().uuid().parse(c.req.param("id"));
  if (id === actor.id) throw new HTTPException(409, { message: "No puedes eliminar tu propia cuenta" });

  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  assertFound(target, "Usuario no encontrado");
  assertCanManageRole(actor.role, target.role);

  if (target.role === "owner" && (await countOwners(db)) <= 1) {
    throw new HTTPException(409, { message: "Debe existir al menos un propietario activo" });
  }

  await db.delete(users).where(eq(users.id, id));
  await writeAudit(db, {
    userId: actor.id,
    action: "delete",
    entity: "user",
    entityId: id,
    meta: { email: target.email, role: target.role },
    ip: clientIp(c),
  });

  return c.json({ ok: true });
});
