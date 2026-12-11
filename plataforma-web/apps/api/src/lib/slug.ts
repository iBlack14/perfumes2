import type { Database } from "@atelier/db";
import { brands, categories, pages, products } from "@atelier/db";
import { eq } from "drizzle-orm";

export function slugify(value: string, fallback = "item"): string {
  const slug = value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/&/g, " y ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 110);
  return slug || fallback;
}

type SlugTable = "products" | "categories" | "brands" | "pages";

async function exists(
  db: Database,
  table: SlugTable,
  slug: string,
): Promise<string | undefined> {
  let row: { id: string } | undefined;
  switch (table) {
    case "products":
      [row] = await db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.slug, slug))
        .limit(1);
      break;
    case "categories":
      [row] = await db
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.slug, slug))
        .limit(1);
      break;
    case "brands":
      [row] = await db
        .select({ id: brands.id })
        .from(brands)
        .where(eq(brands.slug, slug))
        .limit(1);
      break;
    case "pages":
      [row] = await db
        .select({ id: pages.id })
        .from(pages)
        .where(eq(pages.slug, slug))
        .limit(1);
      break;
  }
  return row?.id;
}

/** Genera un slug unico; `excludeId` permite conservar el slug al editar. */
export async function uniqueSlug(
  db: Database,
  table: SlugTable,
  base: string,
  excludeId?: string,
): Promise<string> {
  const clean = slugify(base);
  for (let attempt = 1; attempt <= 50; attempt += 1) {
    const candidate = attempt === 1 ? clean : `${clean}-${attempt}`;
    const found = await exists(db, table, candidate);
    if (!found || found === excludeId) return candidate;
  }
  return `${clean}-${Date.now().toString(36)}`;
}
