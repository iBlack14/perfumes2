import { Hono } from "hono";
import { z } from "zod";
import { HTTPException } from "hono/http-exception";
import { inquiries } from "@atelier/db";
import {
  genderSchema,
  inquiryInputSchema,
  orderInputSchema,
  productStatusSchema,
} from "@atelier/shared";
import type { AppEnv } from "../lib/http";
import { clientIp, getDbFrom, parseJson, parseQuery } from "../lib/http";
import { getProductBySlug, getRelatedProducts, listBrands, listCategories, listProducts, listPublishedPages, getPageWithSections, getSitePayload } from "../lib/catalog";
import { createOrder } from "../lib/orders";
import { rateLimit } from "../lib/rate-limit";
import { verifyPreviewToken } from "../lib/preview";

const productQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(120).optional(),
  brand: z.string().trim().max(120).optional(),
  gender: genderSchema.optional(),
  ids: z.string().trim().max(800).optional(),
  availability: z.enum(["all", "in-stock"]).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  sort: z.enum(["curated", "newest", "price-asc", "price-desc", "name"]).optional(),
  page: z.coerce.number().int().min(1).max(10_000).optional(),
  limit: z.coerce.number().int().min(1).max(48).optional(),
  status: productStatusSchema.optional(),
});

export const publicRoutes = new Hono<AppEnv>();

publicRoutes.get("/site", async (c) => {
  const data = await getSitePayload(getDbFrom(c), false);
  return c.json(data);
});

publicRoutes.get("/preview/site", async (c) => {
  if (!verifyPreviewToken(c.req.query("token"))) {
    throw new HTTPException(401, { message: "Enlace de vista previa vencido o invalido" });
  }
  const data = await getSitePayload(getDbFrom(c), true);
  return c.json(data);
});

publicRoutes.get("/products", async (c) => {
  const query = parseQuery(c, productQuerySchema);
  const data = await listProducts(getDbFrom(c), {
    ...query,
    ids: query.ids ? query.ids.split(",").map((id) => id.trim()).filter(Boolean).slice(0, 24) : undefined,
    status: "published",
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
  });
  return c.json(data);
});

publicRoutes.get("/products/:slug", async (c) => {
  const db = getDbFrom(c);
  const product = await getProductBySlug(db, c.req.param("slug"));
  if (!product) throw new HTTPException(404, { message: "Producto no encontrado" });
  const related = await getRelatedProducts(db, product, 4);
  return c.json({ product, related });
});

publicRoutes.get("/categories", async (c) => {
  return c.json(await listCategories(getDbFrom(c)));
});

publicRoutes.get("/brands", async (c) => {
  return c.json(await listBrands(getDbFrom(c)));
});

publicRoutes.get("/pages", async (c) => {
  return c.json(await listPublishedPages(getDbFrom(c)));
});

publicRoutes.get("/pages/:slug", async (c) => {
  const page = await getPageWithSections(getDbFrom(c), c.req.param("slug"));
  if (!page) throw new HTTPException(404, { message: "Pagina no encontrada" });
  return c.json(page);
});

publicRoutes.post("/orders", async (c) => {
  const ip = clientIp(c);
  const limit = rateLimit(`order:${ip}`, 10, 60 * 60 * 1000);
  if (!limit.allowed) {
    c.header("Retry-After", String(limit.retryAfter));
    throw new HTTPException(429, { message: "Demasiados pedidos. Intenta mas tarde." });
  }
  const input = await parseJson(c, orderInputSchema);
  if (input._gotcha) throw new HTTPException(400, { message: "Solicitud invalida" });
  const order = await createOrder(getDbFrom(c), input);
  return c.json(order, 201);
});

publicRoutes.post("/inquiries", async (c) => {
  const ip = clientIp(c);
  const limit = rateLimit(`inquiry:${ip}`, 5, 60 * 60 * 1000);
  if (!limit.allowed) {
    c.header("Retry-After", String(limit.retryAfter));
    throw new HTTPException(429, { message: "Demasiadas consultas. Intenta mas tarde." });
  }
  const input = await parseJson(c, inquiryInputSchema);
  if (input._gotcha) throw new HTTPException(400, { message: "Solicitud invalida" });
  const db = getDbFrom(c);
  const [created] = await db
    .insert(inquiries)
    .values({
      name: input.name,
      phone: input.phone,
      email: input.email,
      message: input.message,
      productId: input.productId ?? null,
    })
    .returning({ id: inquiries.id });

  return c.json({ ok: true, id: created?.id }, 201);
});
