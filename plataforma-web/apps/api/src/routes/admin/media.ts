import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { z } from "zod";
import { desc, eq, ilike, sql } from "drizzle-orm";
import sharp from "sharp";
import { media, uploadsDir } from "@atelier/db";
import type { AppEnv } from "../../lib/http";
import { assertFound, clientIp, parseQuery, requireAuth, requireRole } from "../../lib/http";
import { writeAudit } from "../../lib/audit";

export const adminMediaRoutes = new Hono<AppEnv>();

adminMediaRoutes.use("*", requireAuth());
const canWrite = requireRole("owner", "admin", "editor");

const MAX_BYTES = 12 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

const listQuery = z.object({
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(24),
});

adminMediaRoutes.get("/", async (c) => {
  const db = c.get("db");
  const query = parseQuery(c, listQuery);
  const where = query.q ? ilike(media.originalName, `%${query.q.replace(/[%_]/g, "\\$&")}%`) : undefined;

  const rows = await db
    .select()
    .from(media)
    .where(where)
    .orderBy(desc(media.createdAt))
    .limit(query.limit)
    .offset((query.page - 1) * query.limit);

  const [totals] = await db.select({ total: sql<number>`count(*)::int` }).from(media).where(where);

  return c.json({
    media: rows,
    page: query.page,
    limit: query.limit,
    total: Number(totals?.total ?? 0),
    totalPages: Math.max(1, Math.ceil(Number(totals?.total ?? 0) / query.limit)),
  });
});

adminMediaRoutes.post("/", canWrite, async (c) => {
  const db = c.get("db");
  let body: Record<string, unknown>;
  try {
    body = (await c.req.parseBody()) as Record<string, unknown>;
  } catch {
    throw new HTTPException(400, { message: "No pudimos leer el archivo enviado" });
  }

  const entry = body.file ?? body.files;
  const file = Array.isArray(entry) ? entry[0] : entry;
  if (!(file instanceof File)) {
    throw new HTTPException(400, { message: "Adjunta una imagen en el campo \"file\"" });
  }
  if (!ALLOWED.has(file.type)) {
    throw new HTTPException(415, { message: "Formato no permitido. Usa JPG, PNG, WebP o AVIF." });
  }
  if (file.size > MAX_BYTES) {
    throw new HTTPException(413, { message: "La imagen supera los 12 MB" });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const filename = `${Date.now().toString(36)}-${randomUUID().slice(0, 8)}.webp`;
  const target = path.join(uploadsDir, filename);

  let width = 0;
  let height = 0;
  let size = 0;
  try {
    const output = await sharp(buffer, { failOn: "none" })
      .rotate()
      .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 84, effort: 4 })
      .toBuffer({ resolveWithObject: true });
    await writeFile(target, output.data);
    width = output.info.width;
    height = output.info.height;
    size = output.info.size;
  } catch (error) {
    console.error("[media] conversion fallida", error);
    throw new HTTPException(422, { message: "No pudimos procesar la imagen" });
  }

  const [created] = await db
    .insert(media)
    .values({
      filename,
      originalName: file.name.slice(0, 200) || filename,
      mime: "image/webp",
      size,
      url: `/uploads/${filename}`,
      width,
      height,
    })
    .returning();

  await writeAudit(db, {
    userId: c.get("user").id,
    action: "upload",
    entity: "media",
    entityId: created?.id ?? "",
    meta: { filename, size },
    ip: clientIp(c),
  });

  return c.json({ media: created }, 201);
});

adminMediaRoutes.delete("/:id", canWrite, async (c) => {
  const db = c.get("db");
  const id = z.string().uuid().parse(c.req.param("id"));
  const [row] = await db.select().from(media).where(eq(media.id, id)).limit(1);
  assertFound(row, "Archivo no encontrado");

  const filePath = path.join(uploadsDir, path.basename(row.filename));
  if (filePath.startsWith(uploadsDir) && existsSync(filePath)) {
    await unlink(filePath).catch((error) => console.error("[media] no se pudo borrar", error));
  }

  await db.delete(media).where(eq(media.id, id));
  await writeAudit(db, {
    userId: c.get("user").id,
    action: "delete",
    entity: "media",
    entityId: id,
    meta: { filename: row.filename },
    ip: clientIp(c),
  });

  return c.json({ ok: true });
});
