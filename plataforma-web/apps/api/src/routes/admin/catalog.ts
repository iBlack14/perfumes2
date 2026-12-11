import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@atelier/db";
import {
  brands,
  categories,
  productVariants,
  products,
} from "@atelier/db";
import {
  brandInputSchema,
  categoryInputSchema,
  productInputSchema,
  productStatusSchema,
  type ProductInput,
} from "@atelier/shared";
import type { AppEnv } from "../../lib/http";
import {
  assertFound,
  clientIp,
  getDbFrom,
  parseJson,
  parseQuery,
  requireAuth,
  requireRole,
} from "../../lib/http";
import { getAdminProduct, listBrands, listCategories, listProducts } from "../../lib/catalog";
import { uniqueSlug } from "../../lib/slug";
import { writeAudit } from "../../lib/audit";

export const adminCatalogRoutes = new Hono<AppEnv>();

adminCatalogRoutes.use("*", requireAuth());
const canWrite = requireRole("owner", "admin", "editor");

const listQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(120).optional(),
  brand: z.string().trim().max(120).optional(),
  status: productStatusSchema.or(z.literal("all")).optional(),
  page: z.coerce.number().int().min(1).max(10_000).optional(),
  limit: z.coerce.number().int().min(1).max(48).optional(),
  sort: z.enum(["curated", "newest", "price-asc", "price-desc", "name"]).optional(),
});

async function resolveTaxonomy(db: Database, input: ProductInput) {
  const [brand] = await db.select({ id: brands.id }).from(brands).where(eq(brands.id, input.brandId)).limit(1);
  if (!brand) throw new HTTPException(422, { message: "La marca seleccionada no existe" });
  if (input.categoryId) {
    const [category] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, input.categoryId))
      .limit(1);
    if (!category) throw new HTTPException(422, { message: "La categoria seleccionada no existe" });
  }
}

function productValues(input: ProductInput) {
  return {
    name: input.name,
    brandId: input.brandId,
    categoryId: input.categoryId ?? null,
    description: input.description,
    priceCents: input.priceCents ?? null,
    compareAtPriceCents: input.compareAtPriceCents ?? null,
    stock: input.stock,
    sku: input.sku,
    status: input.status,
    featured: input.featured,
    isNew: input.isNew,
    images: input.images,
    gender: input.gender,
    family: input.family,
    concentration: input.concentration,
    sizeMl: input.sizeMl ?? null,
    decantAvailable: input.decantAvailable,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
  };
}

adminCatalogRoutes.get("/products", async (c) => {
  const query = parseQuery(c, listQuerySchema);
  const data = await listProducts(getDbFrom(c), {
    ...query,
    status: query.status ?? "all",
  });
  return c.json(data);
});

adminCatalogRoutes.get("/products/:id", async (c) => {
  const id = z.string().uuid().parse(c.req.param("id"));
  const product = await getAdminProduct(getDbFrom(c), id);
  if (!product) throw new HTTPException(404, { message: "Producto no encontrado" });
  return c.json({ product });
});

adminCatalogRoutes.post("/products", canWrite, async (c) => {
  const db = getDbFrom(c);
  const input = await parseJson(c, productInputSchema);
  await resolveTaxonomy(db, input);

  const slug = await uniqueSlug(db, "products", input.slug?.trim() || input.name);
  const user = c.get("user");

  const product = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(products)
      .values({ ...productValues(input), slug })
      .returning({ id: products.id });
    if (!created) throw new HTTPException(500, { message: "No se pudo crear el producto" });
    if (input.variants.length > 0) {
      await tx.insert(productVariants).values(
        input.variants.map((variant, index) => ({
          productId: created.id,
          name: variant.name,
          sizeMl: variant.sizeMl ?? null,
          priceCents: variant.priceCents,
          stock: variant.stock,
          sku: variant.sku,
          sortOrder: index,
        })),
      );
    }
    return created;
  });

  await writeAudit(db, {
    userId: user.id,
    action: "create",
    entity: "product",
    entityId: product.id,
    meta: { name: input.name, slug },
    ip: clientIp(c),
  });

  return c.json({ product: await getAdminProduct(db, product.id) }, 201);
});

adminCatalogRoutes.put("/products/:id", canWrite, async (c) => {
  const db = getDbFrom(c);
  const id = z.string().uuid().parse(c.req.param("id"));
  const [existing] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  assertFound(existing, "Producto no encontrado");

  const input = await parseJson(c, productInputSchema);
  await resolveTaxonomy(db, input);

  const base = input.slug?.trim() ? input.slug : existing.slug;
  const slug = await uniqueSlug(db, "products", base, id);

  await db.transaction(async (tx) => {
    await tx
      .update(products)
      .set({ ...productValues(input), slug })
      .where(eq(products.id, id));
    const existingVariants = await tx
      .select({ id: productVariants.id })
      .from(productVariants)
      .where(eq(productVariants.productId, id));
    const knownIds = new Set(existingVariants.map((variant) => variant.id));
    const incomingIds = new Set(input.variants.map((variant) => variant.id).filter(Boolean));
    for (const variant of input.variants) {
      if (variant.id && !knownIds.has(variant.id)) {
        throw new HTTPException(422, { message: "La variante no pertenece a este producto" });
      }
    }
    for (const variant of existingVariants) {
      if (!incomingIds.has(variant.id)) {
        await tx.delete(productVariants).where(eq(productVariants.id, variant.id));
      }
    }
    for (const [index, variant] of input.variants.entries()) {
      const values = {
          productId: id,
          name: variant.name,
          sizeMl: variant.sizeMl ?? null,
          priceCents: variant.priceCents,
          stock: variant.stock,
          sku: variant.sku,
          sortOrder: index,
      };
      if (variant.id) {
        await tx.update(productVariants).set(values).where(eq(productVariants.id, variant.id));
      } else {
        await tx.insert(productVariants).values(values);
      }
    }
  });

  await writeAudit(db, {
    userId: c.get("user").id,
    action: "update",
    entity: "product",
    entityId: id,
    meta: { name: input.name, slug },
    ip: clientIp(c),
  });

  return c.json({ product: await getAdminProduct(db, id) });
});

adminCatalogRoutes.delete("/products/:id", canWrite, async (c) => {
  const db = getDbFrom(c);
  const id = z.string().uuid().parse(c.req.param("id"));
  const [existing] = await db
    .select({ id: products.id, name: products.name })
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  assertFound(existing, "Producto no encontrado");

  await db.delete(products).where(eq(products.id, id));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "delete",
    entity: "product",
    entityId: id,
    meta: { name: existing.name },
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});

/* ------------------------------ Categorias ----------------------------- */

adminCatalogRoutes.get("/categories", async (c) => {
  return c.json(await listCategories(getDbFrom(c), true));
});

adminCatalogRoutes.post("/categories", canWrite, async (c) => {
  const db = getDbFrom(c);
  const input = await parseJson(c, categoryInputSchema);
  const slug = await uniqueSlug(db, "categories", input.slug?.trim() || input.name);
  const [created] = await db
    .insert(categories)
    .values({ ...input, slug })
    .returning({ id: categories.id });
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "create",
    entity: "category",
    entityId: created?.id ?? "",
    meta: { name: input.name },
    ip: clientIp(c),
  });
  return c.json({ category: created }, 201);
});

adminCatalogRoutes.put("/categories/:id", canWrite, async (c) => {
  const db = getDbFrom(c);
  const id = z.string().uuid().parse(c.req.param("id"));
  const [existing] = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  assertFound(existing, "Categoria no encontrada");
  const input = await parseJson(c, categoryInputSchema);
  const slug = await uniqueSlug(db, "categories", input.slug?.trim() || input.name, id);
  await db.update(categories).set({ ...input, slug }).where(eq(categories.id, id));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "update",
    entity: "category",
    entityId: id,
    meta: { name: input.name },
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});

adminCatalogRoutes.delete("/categories/:id", canWrite, async (c) => {
  const db = getDbFrom(c);
  const id = z.string().uuid().parse(c.req.param("id"));
  const [count] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.categoryId, id));
  if (Number(count?.total ?? 0) > 0) {
    throw new HTTPException(409, { message: "No puedes eliminar una categoria con productos" });
  }
  await db.delete(categories).where(eq(categories.id, id));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "delete",
    entity: "category",
    entityId: id,
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});

/* -------------------------------- Marcas ------------------------------- */

adminCatalogRoutes.get("/brands", async (c) => {
  return c.json(await listBrands(getDbFrom(c), true));
});

adminCatalogRoutes.post("/brands", canWrite, async (c) => {
  const db = getDbFrom(c);
  const input = await parseJson(c, brandInputSchema);
  const slug = await uniqueSlug(db, "brands", input.slug?.trim() || input.name);
  const [created] = await db
    .insert(brands)
    .values({ ...input, slug })
    .returning({ id: brands.id });
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "create",
    entity: "brand",
    entityId: created?.id ?? "",
    meta: { name: input.name },
    ip: clientIp(c),
  });
  return c.json({ brand: created }, 201);
});

adminCatalogRoutes.put("/brands/:id", canWrite, async (c) => {
  const db = getDbFrom(c);
  const id = z.string().uuid().parse(c.req.param("id"));
  const [existing] = await db.select().from(brands).where(eq(brands.id, id)).limit(1);
  assertFound(existing, "Marca no encontrada");
  const input = await parseJson(c, brandInputSchema);
  const slug = await uniqueSlug(db, "brands", input.slug?.trim() || input.name, id);
  await db.update(brands).set({ ...input, slug }).where(eq(brands.id, id));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "update",
    entity: "brand",
    entityId: id,
    meta: { name: input.name },
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});

adminCatalogRoutes.delete("/brands/:id", canWrite, async (c) => {
  const db = getDbFrom(c);
  const id = z.string().uuid().parse(c.req.param("id"));
  const [count] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.brandId, id));
  if (Number(count?.total ?? 0) > 0) {
    throw new HTTPException(409, { message: "No puedes eliminar una marca con productos" });
  }
  await db.delete(brands).where(eq(brands.id, id));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "delete",
    entity: "brand",
    entityId: id,
    ip: clientIp(c),
  });
  return c.json({ ok: true });
});
