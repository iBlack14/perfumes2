import { Hono } from "hono";
import { z } from "zod";
import { and, asc, count, desc, eq, ilike, or, sql } from "drizzle-orm";
import { inquiries, orders } from "@atelier/db";
import {
  inquiryStatusSchema,
  orderStatusSchema,
  ORDER_STATUS_LABELS,
} from "@atelier/shared";
import type { AppEnv } from "../../lib/http";
import {
  assertFound,
  clientIp,
  parseJson,
  parseQuery,
  requireAuth,
  requireRole,
} from "../../lib/http";
import { writeAudit } from "../../lib/audit";
import { updateOrderStatus } from "../../lib/orders";

export const adminOperationsRoutes = new Hono<AppEnv>();

adminOperationsRoutes.use("*", requireAuth());
const canWrite = requireRole("owner", "admin", "editor");

const pageQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.string().trim().max(40).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

/* -------------------------------- Pedidos ------------------------------- */

adminOperationsRoutes.get("/orders", async (c) => {
  const db = c.get("db");
  const query = parseQuery(c, pageQuerySchema);
  const page = query.page;
  const limit = query.limit;

  const conditions = [] as ReturnType<typeof eq>[];
  const parsedStatus = orderStatusSchema.safeParse(query.status);
  if (parsedStatus.success) conditions.push(eq(orders.status, parsedStatus.data));
  if (query.q) {
    const term = `%${query.q.replace(/[%_]/g, "\\$&")}%`;
    const search = or(
      ilike(orders.code, term),
      ilike(orders.customerName, term),
      ilike(orders.phone, term),
      ilike(orders.email, term),
    );
    if (search) conditions.push(search);
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select()
    .from(orders)
    .where(where)
    .orderBy(desc(orders.createdAt))
    .limit(limit)
    .offset((page - 1) * limit);

  const [totals] = await db.select({ total: sql<number>`count(*)::int` }).from(orders).where(where);
  const statusCounts = await db
    .select({ status: orders.status, total: sql<number>`count(*)::int` })
    .from(orders)
    .groupBy(orders.status);

  return c.json({
    orders: rows,
    page,
    limit,
    total: Number(totals?.total ?? 0),
    totalPages: Math.max(1, Math.ceil(Number(totals?.total ?? 0) / limit)),
    statusCounts: Object.fromEntries(statusCounts.map((row) => [row.status, Number(row.total)])),
  });
});

adminOperationsRoutes.get("/orders/:id", async (c) => {
  const id = z.string().uuid().parse(c.req.param("id"));
  const [order] = await c.get("db").select().from(orders).where(eq(orders.id, id)).limit(1);
  assertFound(order, "Pedido no encontrado");
  return c.json({ order, statusLabels: ORDER_STATUS_LABELS });
});

const orderStatusInput = z.object({ status: orderStatusSchema, note: z.string().max(300).optional() });

adminOperationsRoutes.patch("/orders/:id/status", canWrite, async (c) => {
  const db = c.get("db");
  const id = z.string().uuid().parse(c.req.param("id"));
  const input = await parseJson(c, orderStatusInput);
  const result = await updateOrderStatus(db, id, input.status);
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "update_status",
    entity: "order",
    entityId: id,
    meta: { code: result.code, status: input.status, note: input.note ?? "" },
    ip: clientIp(c),
  });
  return c.json({ ok: true, status: result.status, code: result.code });
});

adminOperationsRoutes.delete("/orders/:id", requireRole("owner", "admin"), async (c) => {
  const db = c.get("db");
  const id = z.string().uuid().parse(c.req.param("id"));
  const [order] = await db.select({ code: orders.code }).from(orders).where(eq(orders.id, id)).limit(1);
  assertFound(order, "Pedido no encontrado");
  await db.delete(orders).where(eq(orders.id, id));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "delete",
    entity: "order",
    entityId: id,
    meta: { code: order.code },
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});

/* ------------------------------- Consultas ------------------------------ */

adminOperationsRoutes.get("/inquiries", async (c) => {
  const db = c.get("db");
  const query = parseQuery(c, pageQuerySchema);
  const conditions = [] as ReturnType<typeof eq>[];
  const parsedStatus = inquiryStatusSchema.safeParse(query.status);
  if (parsedStatus.success) conditions.push(eq(inquiries.status, parsedStatus.data));
  if (query.q) {
    const term = `%${query.q.replace(/[%_]/g, "\\$&")}%`;
    const search = or(
      ilike(inquiries.name, term),
      ilike(inquiries.phone, term),
      ilike(inquiries.email, term),
      ilike(inquiries.message, term),
    );
    if (search) conditions.push(search);
  }
  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select()
    .from(inquiries)
    .where(where)
    .orderBy(asc(inquiries.status), desc(inquiries.createdAt))
    .limit(query.limit)
    .offset((query.page - 1) * query.limit);

  const [totals] = await db.select({ total: count() }).from(inquiries).where(where);

  return c.json({
    inquiries: rows,
    page: query.page,
    limit: query.limit,
    total: Number(totals?.total ?? 0),
    totalPages: Math.max(1, Math.ceil(Number(totals?.total ?? 0) / query.limit)),
  });
});

adminOperationsRoutes.patch("/inquiries/:id", canWrite, async (c) => {
  const db = c.get("db");
  const id = z.string().uuid().parse(c.req.param("id"));
  const [existing] = await db.select({ id: inquiries.id }).from(inquiries).where(eq(inquiries.id, id)).limit(1);
  assertFound(existing, "Consulta no encontrada");
  const input = await parseJson(c, z.object({ status: inquiryStatusSchema }));
  await db.update(inquiries).set({ status: input.status }).where(eq(inquiries.id, id));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "update_status",
    entity: "inquiry",
    entityId: id,
    meta: { status: input.status },
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});

adminOperationsRoutes.delete("/inquiries/:id", canWrite, async (c) => {
  const db = c.get("db");
  const id = z.string().uuid().parse(c.req.param("id"));
  await db.delete(inquiries).where(eq(inquiries.id, id));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "delete",
    entity: "inquiry",
    entityId: id,
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});
