import {
  and,
  asc,
  desc,
  eq,
  gt,
  gte,
  ilike,
  inArray,
  lte,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import type { Database } from "@atelier/db";
import {
  banners,
  brands,
  categories,
  pages,
  productVariants,
  products,
  sections,
  settings,
  testimonials,
} from "@atelier/db";
import type {
  Gender,
  Paginated,
  ProductStatus,
  PublicProduct,
  Section,
  SitePayload,
} from "@atelier/shared";
import { parseSectionData } from "@atelier/shared";

type ProductFilters = {
  q?: string;
  category?: string;
  brand?: string;
  gender?: Gender;
  ids?: string[];
  availability?: "all" | "in-stock";
  minPrice?: number;
  maxPrice?: number;
  featured?: boolean;
  status?: ProductStatus | "all";
  sort?: "curated" | "newest" | "price-asc" | "price-desc" | "name";
  page?: number;
  limit?: number;
};

const productColumns = {
  id: products.id,
  sourceId: products.sourceId,
  slug: products.slug,
  name: products.name,
  description: products.description,
  priceCents: products.priceCents,
  compareAtPriceCents: products.compareAtPriceCents,
  stock: products.stock,
  sku: products.sku,
  status: products.status,
  featured: products.featured,
  isNew: products.isNew,
  images: products.images,
  gender: products.gender,
  family: products.family,
  concentration: products.concentration,
  sizeMl: products.sizeMl,
  decantAvailable: products.decantAvailable,
  seoTitle: products.seoTitle,
  seoDescription: products.seoDescription,
  createdAt: products.createdAt,
  brandId: brands.id,
  brandName: brands.name,
  brandSlug: brands.slug,
  categoryId: categories.id,
  categoryName: categories.name,
  categorySlug: categories.slug,
};

type ProductRowJoined = {
  id: string;
  sourceId: string;
  slug: string;
  name: string;
  description: string;
  priceCents: number | null;
  compareAtPriceCents: number | null;
  stock: number;
  sku: string;
  status: ProductStatus;
  featured: boolean;
  isNew: boolean;
  images: string[];
  gender: Gender;
  family: string;
  concentration: string;
  sizeMl: number | null;
  decantAvailable: boolean;
  seoTitle: string;
  seoDescription: string;
  createdAt: Date;
  brandId: string;
  brandName: string;
  brandSlug: string;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
};

type VariantRow = {
  id: string;
  productId: string;
  name: string;
  sizeMl: number | null;
  priceCents: number;
  stock: number;
  sku: string;
  sortOrder: number;
};

function mapProduct(
  row: ProductRowJoined,
  variants: VariantRow[],
): PublicProduct & { sku: string; sourceId: string; compareAtPriceCents: number | null } {
  return {
    id: row.id,
    sourceId: row.sourceId,
    slug: row.slug,
    name: row.name,
    brand: { id: row.brandId, name: row.brandName, slug: row.brandSlug },
    category:
      row.categoryId && row.categoryName && row.categorySlug
        ? { id: row.categoryId, name: row.categoryName, slug: row.categorySlug }
        : null,
    description: row.description,
    priceCents: row.priceCents,
    compareAtPriceCents: row.compareAtPriceCents,
    stock: row.stock,
    sku: row.sku,
    images: row.images ?? [],
    gender: row.gender,
    family: row.family,
    concentration: row.concentration,
    sizeMl: row.sizeMl,
    decantAvailable: row.decantAvailable,
    featured: row.featured,
    isNew: row.isNew,
    status: row.status,
    variants: variants.map((variant) => ({
      id: variant.id,
      name: variant.name,
      sizeMl: variant.sizeMl,
      priceCents: variant.priceCents,
      stock: variant.stock,
      sku: variant.sku,
    })),
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    createdAt: row.createdAt.toISOString(),
  };
}

function buildWhere(filters: ProductFilters): SQL[] {
  const conditions: SQL[] = [];
  if (filters.status && filters.status !== "all") {
    conditions.push(eq(products.status, filters.status));
  }
  if (!filters.status) conditions.push(eq(products.status, "published"));
  if (filters.q?.trim()) {
    const term = `%${filters.q.trim().replace(/[%_]/g, "\\$&")}%`;
    conditions.push(
      or(
        ilike(products.name, term),
        ilike(brands.name, term),
        ilike(products.family, term),
        ilike(products.concentration, term),
      ) as SQL,
    );
  }
  if (filters.category) conditions.push(eq(categories.slug, filters.category));
  if (filters.brand) conditions.push(eq(brands.slug, filters.brand));
  if (filters.ids && filters.ids.length > 0) conditions.push(inArray(products.id, filters.ids));
  if (filters.gender) conditions.push(eq(products.gender, filters.gender));
  if (filters.availability === "in-stock") conditions.push(gt(products.stock, 0));
  if (typeof filters.minPrice === "number") conditions.push(gte(products.priceCents, filters.minPrice));
  if (typeof filters.maxPrice === "number") conditions.push(lte(products.priceCents, filters.maxPrice));
  if (typeof filters.featured === "boolean") conditions.push(eq(products.featured, filters.featured));
  return conditions;
}

function orderBy(sort: ProductFilters["sort"]) {
  switch (sort) {
    case "price-asc":
      return [asc(products.priceCents), asc(products.name)];
    case "price-desc":
      return [desc(products.priceCents), asc(products.name)];
    case "name":
      return [asc(products.name)];
    case "newest":
      return [desc(products.createdAt), asc(products.name)];
    default:
      return [desc(products.featured), desc(products.createdAt), asc(products.name)];
  }
}

async function fetchVariants(db: Database, productIds: string[]) {
  const grouped = new Map<string, VariantRow[]>();
  if (productIds.length === 0) return grouped;
  const rows = await db
    .select({
      id: productVariants.id,
      productId: productVariants.productId,
      name: productVariants.name,
      sizeMl: productVariants.sizeMl,
      priceCents: productVariants.priceCents,
      stock: productVariants.stock,
      sku: productVariants.sku,
      sortOrder: productVariants.sortOrder,
    })
    .from(productVariants)
    .where(inArray(productVariants.productId, productIds))
    .orderBy(asc(productVariants.sortOrder));
  for (const row of rows) {
    const list = grouped.get(row.productId) ?? [];
    list.push(row);
    grouped.set(row.productId, list);
  }
  return grouped;
}

export async function listProducts(
  db: Database,
  filters: ProductFilters = {},
): Promise<Paginated<PublicProduct>> {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(48, Math.max(1, filters.limit ?? 12));
  const where = buildWhere(filters);
  const whereClause = where.length > 0 ? and(...where) : undefined;

  const rows = await db
    .select(productColumns)
    .from(products)
    .innerJoin(brands, eq(brands.id, products.brandId))
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(whereClause)
    .orderBy(...orderBy(filters.sort))
    .limit(limit)
    .offset((page - 1) * limit);

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .innerJoin(brands, eq(brands.id, products.brandId))
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(whereClause);

  const total = Number(countRow?.count ?? 0);
  const variants = await fetchVariants(
    db,
    rows.map((row) => row.id),
  );

  return {
    items: rows.map((row) => mapProduct(row, variants.get(row.id) ?? [])),
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getProductBySlug(
  db: Database,
  slug: string,
): Promise<PublicProduct | null> {
  const [row] = await db
    .select(productColumns)
    .from(products)
    .innerJoin(brands, eq(brands.id, products.brandId))
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(and(eq(products.slug, slug), eq(products.status, "published")))
    .limit(1);
  if (!row) return null;
  const variants = await fetchVariants(db, [row.id]);
  return mapProduct(row, variants.get(row.id) ?? []);
}

export async function getAdminProduct(db: Database, id: string) {
  const [row] = await db
    .select(productColumns)
    .from(products)
    .innerJoin(brands, eq(brands.id, products.brandId))
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(eq(products.id, id))
    .limit(1);
  if (!row) return null;
  const variants = await fetchVariants(db, [row.id]);
  return mapProduct(row, variants.get(row.id) ?? []);
}

export async function getRelatedProducts(
  db: Database,
  product: PublicProduct,
  limit = 4,
): Promise<PublicProduct[]> {
  const conditions: SQL[] = [eq(products.status, "published"), ne(products.id, product.id)];
  const affinity = product.category
    ? or(eq(products.categoryId, product.category.id), eq(products.brandId, product.brand.id))
    : eq(products.brandId, product.brand.id);
  if (affinity) conditions.push(affinity);

  const rows = await db
    .select(productColumns)
    .from(products)
    .innerJoin(brands, eq(brands.id, products.brandId))
    .leftJoin(categories, eq(categories.id, products.categoryId))
    .where(and(...conditions))
    .orderBy(desc(products.featured), desc(products.createdAt))
    .limit(limit);
  const variants = await fetchVariants(
    db,
    rows.map((row) => row.id),
  );
  return rows.map((row) => mapProduct(row, variants.get(row.id) ?? []));
}

export async function listCategories(db: Database, includeInactive = false) {
  const rows = await db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      description: categories.description,
      image: categories.image,
      sortOrder: categories.sortOrder,
      active: categories.active,
      productCount: sql<number>`count(${products.id})::int`,
    })
    .from(categories)
    .leftJoin(products, eq(products.categoryId, categories.id))
    .where(includeInactive ? undefined : eq(categories.active, true))
    .groupBy(categories.id)
    .orderBy(asc(categories.sortOrder), asc(categories.name));
  return rows;
}

export async function listBrands(db: Database, includeInactive = false) {
  const rows = await db
    .select({
      id: brands.id,
      name: brands.name,
      slug: brands.slug,
      description: brands.description,
      logo: brands.logo,
      featured: brands.featured,
      sortOrder: brands.sortOrder,
      active: brands.active,
      productCount: sql<number>`count(${products.id})::int`,
    })
    .from(brands)
    .leftJoin(products, eq(products.brandId, brands.id))
    .where(includeInactive ? undefined : eq(brands.active, true))
    .groupBy(brands.id)
    .orderBy(asc(brands.sortOrder), asc(brands.name));
  return rows;
}

export async function getSitePayload(db: Database, preview = false): Promise<SitePayload> {
  const [settingsRow] = await db.select().from(settings).where(eq(settings.id, 1)).limit(1);
  if (!settingsRow) throw new Error("La configuracion del sitio no existe");

  const settingsData = preview
    ? (settingsRow.draftData ?? settingsRow.data)
    : settingsRow.data;

  const sectionRows = await db
    .select()
    .from(sections)
    .where(and(eq(sections.pageSlug, "home"), eq(sections.visible, true)))
    .orderBy(asc(sections.sortOrder));

  const sectionItems: Section[] = sectionRows.map((row) => {
    const data = preview ? (row.draftData ?? row.data) : row.data;
    return {
      id: row.id,
      pageSlug: row.pageSlug,
      type: row.type,
      sortOrder: row.sortOrder,
      visible: row.visible,
      data: parseSectionData(row.type, data),
      updatedAt: row.updatedAt.toISOString(),
    };
  });

  const bannerRows = await db
    .select({
      id: banners.id,
      placement: banners.placement,
      eyebrow: banners.eyebrow,
      title: banners.title,
      subtitle: banners.subtitle,
      image: banners.image,
      ctaLabel: banners.ctaLabel,
      ctaHref: banners.ctaHref,
    })
    .from(banners)
    .where(and(eq(banners.active, true), eq(banners.placement, "home")))
    .orderBy(asc(banners.sortOrder));

  const testimonialRows = await db
    .select({
      id: testimonials.id,
      name: testimonials.name,
      location: testimonials.location,
      quote: testimonials.quote,
      rating: testimonials.rating,
      image: testimonials.image,
    })
    .from(testimonials)
    .where(eq(testimonials.active, true))
    .orderBy(asc(testimonials.sortOrder));

  const categoryRows = await listCategories(db);
  const featured = await listProducts(db, {
    featured: true,
    status: "published",
    limit: 8,
    sort: "curated",
  });

  const [productCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.status, "published"));
  const [brandCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(brands)
    .where(eq(brands.active, true));
  const [inStockCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(and(eq(products.status, "published"), gt(products.stock, 0)));

  return {
    settings: settingsData,
    sections: sectionItems,
    banners: bannerRows,
    testimonials: testimonialRows,
    categories: categoryRows.map(({ active, productCount: count, sortOrder, ...category }) => ({
      ...category,
      productCount: count,
    })) as SitePayload["categories"],
    featured: featured.items,
    stats: {
      products: Number(productCount?.count ?? 0),
      brands: Number(brandCount?.count ?? 0),
      inStock: Number(inStockCount?.count ?? 0),
    },
  };
}

export async function listPublishedPages(db: Database) {
  return db
    .select({ slug: pages.slug, title: pages.title, updatedAt: pages.updatedAt })
    .from(pages)
    .where(eq(pages.status, "published"))
    .orderBy(asc(pages.title));
}

export async function getPageWithSections(db: Database, slug: string) {
  const [page] = await db
    .select()
    .from(pages)
    .where(and(eq(pages.slug, slug), eq(pages.status, "published")))
    .limit(1);
  if (!page) return null;

  const sectionRows = await db
    .select()
    .from(sections)
    .where(and(eq(sections.pageSlug, slug), eq(sections.visible, true)))
    .orderBy(asc(sections.sortOrder));

  return {
    ...page,
    sections: sectionRows.map((row) => ({
      id: row.id,
      pageSlug: row.pageSlug,
      type: row.type,
      sortOrder: row.sortOrder,
      visible: row.visible,
      data: parseSectionData(row.type, row.data),
    })) as Section[],
  };
}

export async function getAdminStats(db: Database) {
  const [productCount] = await db.select({ count: sql<number>`count(*)::int` }).from(products);
  const [publishedCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.status, "published"));
  const [outOfStock] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.stock, 0));
  const [brandCount] = await db.select({ count: sql<number>`count(*)::int` }).from(brands);
  const [categoryCount] = await db.select({ count: sql<number>`count(*)::int` }).from(categories);
  return {
    products: Number(productCount?.count ?? 0),
    published: Number(publishedCount?.count ?? 0),
    outOfStock: Number(outOfStock?.count ?? 0),
    brands: Number(brandCount?.count ?? 0),
    categories: Number(categoryCount?.count ?? 0),
  };
}
