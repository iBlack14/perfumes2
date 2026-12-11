import { Hono } from "hono";
import { z } from "zod";
import { desc, eq, sql } from "drizzle-orm";
import {
  auditLogs,
  banners,
  brands,
  categories,
  inquiries,
  orders,
  pages,
  products,
  sections,
  settings,
  testimonials,
  users,
} from "@atelier/db";
import type { AppEnv } from "../../lib/http";
import { parseQuery, requireAuth, requireRole } from "../../lib/http";
import { getAdminStats } from "../../lib/catalog";

export const adminInsightRoutes = new Hono<AppEnv>();

adminInsightRoutes.use("*", requireAuth());
const canRead = requireRole("owner", "admin", "editor", "viewer");

const pageQuerySchema = z.object({
  entity: z.string().trim().max(40).optional(),
  action: z.string().trim().max(40).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});

adminInsightRoutes.get("/dashboard", canRead, async (c) => {
  const db = c.get("db");
  const stats = await getAdminStats(db);

  const recentOrders = await db
    .select({
      id: orders.id,
      code: orders.code,
      customerName: orders.customerName,
      totalCents: orders.totalCents,
      status: orders.status,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .orderBy(desc(orders.createdAt))
    .limit(5);

  const recentInquiries = await db
    .select({
      id: inquiries.id,
      name: inquiries.name,
      phone: inquiries.phone,
      message: inquiries.message,
      status: inquiries.status,
      createdAt: inquiries.createdAt,
    })
    .from(inquiries)
    .orderBy(desc(inquiries.createdAt))
    .limit(5);

  const [revenue] = await db
    .select({ total: sql<number>`coalesce(sum(${orders.totalCents}), 0)::int` })
    .from(orders)
    .where(sql`${orders.status} <> 'cancelled'`);

  const [pending] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(inquiries)
    .where(eq(inquiries.status, "new"));

  const lowStock = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      stock: products.stock,
      images: products.images,
    })
    .from(products)
    .where(sql`${products.stock} between 1 and 3 and ${products.status} = 'published'`)
    .orderBy(products.stock)
    .limit(6);

  return c.json({
    stats: {
      ...stats,
      revenueCents: Number(revenue?.total ?? 0),
      newInquiries: Number(pending?.total ?? 0),
    },
    recentOrders: recentOrders.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
    recentInquiries: recentInquiries.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
    lowStock,
  });
});

adminInsightRoutes.get("/activity", requireRole("owner", "admin"), async (c) => {
  const db = c.get("db");
  const query = parseQuery(c, pageQuerySchema);

  const conditions = [];
  if (query.entity) conditions.push(eq(auditLogs.entity, query.entity));
  if (query.action) conditions.push(eq(auditLogs.action, query.action));
  const where = conditions.length > 0 ? sql.join(conditions, sql` and `) : undefined;

  const rows = await db
    .select({
      id: auditLogs.id,
      action: auditLogs.action,
      entity: auditLogs.entity,
      entityId: auditLogs.entityId,
      meta: auditLogs.meta,
      ip: auditLogs.ip,
      createdAt: auditLogs.createdAt,
      userName: users.name,
      userEmail: users.email,
    })
    .from(auditLogs)
    .leftJoin(users, eq(users.id, auditLogs.userId))
    .where(where)
    .orderBy(desc(auditLogs.createdAt))
    .limit(query.limit)
    .offset((query.page - 1) * query.limit);

  const [totals] = await db.select({ total: sql<number>`count(*)::int` }).from(auditLogs).where(where);

  return c.json({
    activity: rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
    page: query.page,
    limit: query.limit,
    total: Number(totals?.total ?? 0),
    totalPages: Math.max(1, Math.ceil(Number(totals?.total ?? 0) / query.limit)),
  });
});

/** Exportacion JSON para respaldo o migracion entre instancias. */
adminInsightRoutes.get("/backup", requireRole("owner", "admin"), async (c) => {
  const db = c.get("db");
  const [
    settingsRows,
    sectionRows,
    pageRows,
    bannerRows,
    testimonialRows,
    brandRows,
    categoryRows,
    productRows,
  ] = await Promise.all([
    db.select().from(settings),
    db.select().from(sections),
    db.select().from(pages),
    db.select().from(banners),
    db.select().from(testimonials),
    db.select().from(brands),
    db.select().from(categories),
    db.select().from(products),
  ]);

  c.header("Content-Disposition", `attachment; filename="atelier-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  return c.json({
    format: "atelier-backup@1",
    generatedAt: new Date().toISOString(),
    settings: settingsRows[0] ?? null,
    sections: sectionRows,
    pages: pageRows,
    banners: bannerRows,
    testimonials: testimonialRows,
    brands: brandRows,
    categories: categoryRows,
    products: productRows,
  });
});
