import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { Database } from "@atelier/db";
import {
  banners,
  pages,
  sections,
  settings,
  testimonials,
} from "@atelier/db";
import {
  bannerInputSchema,
  parseSectionData,
  sectionTypeSchema,
  settingsSchema,
  slugSchema,
  testimonialInputSchema,
  type SectionType,
} from "@atelier/shared";
import type { AppEnv } from "../../lib/http";
import {
  assertFound,
  clientIp,
  getDbFrom,
  parseJson,
  requireAuth,
  requireRole,
} from "../../lib/http";
import { writeAudit } from "../../lib/audit";
import { uniqueSlug } from "../../lib/slug";
import { createPreviewToken } from "../../lib/preview";
import { env } from "../../env";

export const adminContentRoutes = new Hono<AppEnv>();

adminContentRoutes.use("*", requireAuth());
const canWrite = requireRole("owner", "admin", "editor");
const canManageSettings = requireRole("owner", "admin");

const createSectionSchema = z.object({
  pageSlug: slugSchema.default("home"),
  type: sectionTypeSchema,
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  visible: z.boolean().default(true),
  data: z.unknown(),
});

const updateSectionSchema = z.object({
  pageSlug: slugSchema.optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
  visible: z.boolean().optional(),
  data: z.unknown().optional(),
  publish: z.boolean().optional(),
});

const reorderSchema = z.object({
  pageSlug: slugSchema.default("home"),
  order: z.array(z.object({ id: z.string().uuid(), sortOrder: z.coerce.number().int().min(0).max(999) })).max(80),
});

async function assertPageExists(db: Database, pageSlug: string) {
  if (pageSlug === "home") return;
  const [page] = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, pageSlug)).limit(1);
  if (!page) throw new HTTPException(422, { message: "La pagina indicada no existe" });
}

/* ------------------------------- Secciones ------------------------------ */

adminContentRoutes.get("/sections", async (c) => {
  const pageSlug = c.req.query("page")?.trim() || "home";
  const rows = await c
    .get("db")
    .select()
    .from(sections)
    .where(eq(sections.pageSlug, pageSlug))
    .orderBy(asc(sections.sortOrder), asc(sections.createdAt));

  return c.json({
    sections: rows.map((row) => ({
      id: row.id,
      pageSlug: row.pageSlug,
      type: row.type,
      sortOrder: row.sortOrder,
      visible: row.visible,
      data: row.data,
      draftData: row.draftData,
      hasDraft: row.draftData !== null,
      updatedAt: row.updatedAt.toISOString(),
    })),
  });
});

adminContentRoutes.post("/sections", canWrite, async (c) => {
  const db = c.get("db");
  const input = await parseJson(c, createSectionSchema);
  await assertPageExists(db, input.pageSlug);
  const data = parseSectionData(input.type, input.data);

  const [created] = await db
    .insert(sections)
    .values({
      pageSlug: input.pageSlug,
      type: input.type,
      sortOrder: input.sortOrder,
      visible: input.visible,
      data,
    })
    .returning({ id: sections.id });

  await writeAudit(db, {
    userId: c.get("user").id,
    action: "create",
    entity: "section",
    entityId: created?.id ?? "",
    meta: { type: input.type, pageSlug: input.pageSlug },
    ip: clientIp(c),
  });

  return c.json({ id: created?.id }, 201);
});

adminContentRoutes.put("/sections/:id", canWrite, async (c) => {
  const db = c.get("db");
  const id = z.string().uuid().parse(c.req.param("id"));
  const [existing] = await db.select().from(sections).where(eq(sections.id, id)).limit(1);
  assertFound(existing, "Seccion no encontrada");

  const input = await parseJson(c, updateSectionSchema);
  if (input.pageSlug) await assertPageExists(db, input.pageSlug);

  const type: SectionType = existing.type;
  const data = input.data !== undefined ? parseSectionData(type, input.data) : undefined;

  const patch = {
    pageSlug: input.pageSlug ?? existing.pageSlug,
    sortOrder: input.sortOrder ?? existing.sortOrder,
    visible: input.visible ?? existing.visible,
    ...(data !== undefined
      ? input.publish
        ? { data, draftData: null }
        : { draftData: data }
      : {}),
  };

  await db.update(sections).set(patch).where(eq(sections.id, id));

  await writeAudit(db, {
    userId: c.get("user").id,
    action: input.publish ? "update_published" : "update",
    entity: "section",
    entityId: id,
    meta: { type, draft: !input.publish },
    ip: clientIp(c),
  });

  return c.json({ ok: true });
});

adminContentRoutes.post("/sections/:id/publish", canWrite, async (c) => {
  const db = c.get("db");
  const id = z.string().uuid().parse(c.req.param("id"));
  const [row] = await db.select().from(sections).where(eq(sections.id, id)).limit(1);
  assertFound(row, "Seccion no encontrada");
  if (row.draftData === null) return c.json({ ok: true, message: "Sin cambios pendientes" });

  await db
    .update(sections)
    .set({ data: row.draftData, draftData: null })
    .where(eq(sections.id, id));

  await writeAudit(db, {
    userId: c.get("user").id,
    action: "publish",
    entity: "section",
    entityId: id,
    meta: { type: row.type },
    ip: clientIp(c),
  });

  return c.json({ ok: true });
});

adminContentRoutes.post("/sections/:id/discard-draft", canWrite, async (c) => {
  const db = c.get("db");
  const id = z.string().uuid().parse(c.req.param("id"));
  await db.update(sections).set({ draftData: null }).where(eq(sections.id, id));
  return c.json({ ok: true });
});

adminContentRoutes.delete("/sections/:id", canWrite, async (c) => {
  const db = c.get("db");
  const id = z.string().uuid().parse(c.req.param("id"));
  const [row] = await db.select().from(sections).where(eq(sections.id, id)).limit(1);
  assertFound(row, "Seccion no encontrada");
  await db.delete(sections).where(eq(sections.id, id));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "delete",
    entity: "section",
    entityId: id,
    meta: { type: row.type, pageSlug: row.pageSlug },
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});

adminContentRoutes.post("/sections/reorder", canWrite, async (c) => {
  const db = c.get("db");
  const input = await parseJson(c, reorderSchema);
  if (input.order.length > 0) {
    const ids = input.order.map((item) => item.id);
    const owned = await db
      .select({ id: sections.id })
      .from(sections)
      .where(and(inArray(sections.id, ids), eq(sections.pageSlug, input.pageSlug)));
    if (owned.length !== ids.length) {
      throw new HTTPException(422, { message: "El orden incluye secciones de otra pagina" });
    }
    await db.transaction(async (tx) => {
      for (const item of input.order) {
        await tx.update(sections).set({ sortOrder: item.sortOrder }).where(eq(sections.id, item.id));
      }
    });
  }
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "reorder",
    entity: "section",
    entityId: input.pageSlug,
    meta: { count: input.order.length },
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});

/* ------------------------------ Configuracion --------------------------- */

adminContentRoutes.get("/settings", canManageSettings, async (c) => {
  const [row] = await c.get("db").select().from(settings).where(eq(settings.id, 1)).limit(1);
  assertFound(row, "Configuracion no inicializada");
  return c.json({
    data: row.data,
    draftData: row.draftData,
    hasDraft: row.draftData !== null,
    updatedAt: row.updatedAt.toISOString(),
  });
});

adminContentRoutes.put("/settings", canManageSettings, async (c) => {
  const db = c.get("db");
  const input = await parseJson(c, settingsSchema);
  await db.update(settings).set({ draftData: input }).where(eq(settings.id, 1));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "update",
    entity: "settings",
    entityId: "site",
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});

adminContentRoutes.post("/settings/publish", canManageSettings, async (c) => {
  const db = c.get("db");
  const [row] = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
  assertFound(row, "Configuracion no inicializada");
  if (row.draftData === null) return c.json({ ok: true, message: "Sin cambios pendientes" });
  await db.update(settings).set({ data: row.draftData, draftData: null }).where(eq(settings.id, 1));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "publish",
    entity: "settings",
    entityId: "site",
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});

adminContentRoutes.post("/settings/discard-draft", canManageSettings, async (c) => {
  await c.get("db").update(settings).set({ draftData: null }).where(eq(settings.id, 1));
  return c.json({ ok: true });
});

adminContentRoutes.post("/preview-link", canWrite, async (c) => {
  const token = createPreviewToken();
  return c.json({ url: `${env.SITE_ORIGIN}/preview?token=${encodeURIComponent(token)}`, expiresIn: 600 });
});

/* -------------------------------- Banners ------------------------------- */

adminContentRoutes.get("/banners", async (c) => {
  const rows = await c.get("db").select().from(banners).orderBy(asc(banners.sortOrder), asc(banners.createdAt));
  return c.json({ banners: rows });
});

const bannerUpdateSchema = bannerInputSchema.partial();

adminContentRoutes.post("/banners", canWrite, async (c) => {
  const db = c.get("db");
  const input = await parseJson(c, bannerInputSchema);
  const [created] = await db.insert(banners).values(input).returning({ id: banners.id });
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "create",
    entity: "banner",
    entityId: created?.id ?? "",
    meta: { title: input.title },
    ip: clientIp(c),
  });
  return c.json({ id: created?.id }, 201);
});

adminContentRoutes.put("/banners/:id", canWrite, async (c) => {
  const db = c.get("db");
  const id = z.string().uuid().parse(c.req.param("id"));
  const [existing] = await db.select().from(banners).where(eq(banners.id, id)).limit(1);
  assertFound(existing, "Banner no encontrado");
  const patch = await parseJson(c, bannerUpdateSchema);
  await db.update(banners).set(patch).where(eq(banners.id, id));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "update",
    entity: "banner",
    entityId: id,
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});

adminContentRoutes.delete("/banners/:id", canWrite, async (c) => {
  const db = c.get("db");
  const id = z.string().uuid().parse(c.req.param("id"));
  await db.delete(banners).where(eq(banners.id, id));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "delete",
    entity: "banner",
    entityId: id,
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});

/* ------------------------------ Testimonios ----------------------------- */

adminContentRoutes.get("/testimonials", async (c) => {
  const rows = await c
    .get("db")
    .select()
    .from(testimonials)
    .orderBy(asc(testimonials.sortOrder), asc(testimonials.createdAt));
  return c.json({ testimonials: rows });
});

const testimonialUpdateSchema = testimonialInputSchema.partial();

adminContentRoutes.post("/testimonials", canWrite, async (c) => {
  const db = c.get("db");
  const input = await parseJson(c, testimonialInputSchema);
  const [created] = await db.insert(testimonials).values(input).returning({ id: testimonials.id });
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "create",
    entity: "testimonial",
    entityId: created?.id ?? "",
    meta: { name: input.name },
    ip: clientIp(c),
  });
  return c.json({ id: created?.id }, 201);
});

adminContentRoutes.put("/testimonials/:id", canWrite, async (c) => {
  const db = c.get("db");
  const id = z.string().uuid().parse(c.req.param("id"));
  const [existing] = await db.select().from(testimonials).where(eq(testimonials.id, id)).limit(1);
  assertFound(existing, "Testimonio no encontrado");
  const patch = await parseJson(c, testimonialUpdateSchema);
  await db.update(testimonials).set(patch).where(eq(testimonials.id, id));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "update",
    entity: "testimonial",
    entityId: id,
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});

adminContentRoutes.delete("/testimonials/:id", canWrite, async (c) => {
  const db = c.get("db");
  const id = z.string().uuid().parse(c.req.param("id"));
  await db.delete(testimonials).where(eq(testimonials.id, id));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "delete",
    entity: "testimonial",
    entityId: id,
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});

/* --------------------------------- Paginas ------------------------------ */

const pageInputSchema = z.object({
  title: z.string().trim().min(1).max(140),
  slug: z.string().trim().max(120).optional(),
  status: z.enum(["published", "draft"]).default("published"),
  seoTitle: z.string().trim().max(180).default(""),
  seoDescription: z.string().trim().max(320).default(""),
});

const reservedPageSlugs = new Set(["home", "catalogo", "producto", "marcas", "contacto", "carrito", "preview"]);

function assertPageSlugAvailable(slug: string) {
  if (reservedPageSlugs.has(slug)) {
    throw new HTTPException(422, { message: `La ruta "${slug}" está reservada para el sitio` });
  }
}

adminContentRoutes.get("/pages", async (c) => {
  const rows = await c.get("db").select().from(pages).orderBy(asc(pages.title));
  return c.json({ pages: rows });
});

adminContentRoutes.post("/pages", canManageSettings, async (c) => {
  const db = c.get("db");
  const input = await parseJson(c, pageInputSchema);
  const slug = await uniqueSlug(db, "pages", input.slug?.trim() || input.title);
  assertPageSlugAvailable(slug);
  const [created] = await db
    .insert(pages)
    .values({
      title: input.title,
      slug,
      status: input.status,
      seoTitle: input.seoTitle,
      seoDescription: input.seoDescription,
    })
    .returning({ id: pages.id, slug: pages.slug });
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "create",
    entity: "page",
    entityId: created?.id ?? "",
    meta: { title: input.title, slug },
    ip: clientIp(c),
  });
  return c.json({ page: created }, 201);
});

adminContentRoutes.put("/pages/:id", canManageSettings, async (c) => {
  const db = c.get("db");
  const id = z.string().uuid().parse(c.req.param("id"));
  const [existing] = await db.select().from(pages).where(eq(pages.id, id)).limit(1);
  assertFound(existing, "Pagina no encontrada");
  const input = await parseJson(c, pageInputSchema);
  const slug = await uniqueSlug(db, "pages", input.slug?.trim() || input.title, id);
  assertPageSlugAvailable(slug);
  await db
    .update(pages)
    .set({
      title: input.title,
      slug,
      status: input.status,
      seoTitle: input.seoTitle,
      seoDescription: input.seoDescription,
    })
    .where(eq(pages.id, id));
  if (slug !== existing.slug) {
    await db.update(sections).set({ pageSlug: slug }).where(eq(sections.pageSlug, existing.slug));
  }
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "update",
    entity: "page",
    entityId: id,
    meta: { title: input.title, slug },
    ip: clientIp(c),
  });
  return c.json({ ok: true, slug });
});

adminContentRoutes.delete("/pages/:id", canManageSettings, async (c) => {
  const db = c.get("db");
  const id = z.string().uuid().parse(c.req.param("id"));
  const [existing] = await db.select().from(pages).where(eq(pages.id, id)).limit(1);
  assertFound(existing, "Pagina no encontrada");
  await db.transaction(async (tx) => {
    await tx.delete(sections).where(eq(sections.pageSlug, existing.slug));
    await tx.delete(pages).where(eq(pages.id, id));
  });
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "delete",
    entity: "page",
    entityId: id,
    meta: { slug: existing.slug },
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});
