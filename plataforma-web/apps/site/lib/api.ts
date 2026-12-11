import type {
  Gender,
  Paginated,
  ProductStatus,
  PublicProduct,
  SitePayload,
} from "@atelier/shared";
import { connection } from "next/server";
import { replaceLegacyBrand } from "@/lib/brand";

const API_BASE = (process.env.API_INTERNAL_URL || "http://127.0.0.1:4000").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type FetchOptions = {
  revalidate?: number;
  tags?: string[];
  noStore?: boolean;
  token?: string;
};

async function apiFetch<T>(path: string, options: FetchOptions = {}): Promise<T> {
  // El contenido CMS no está disponible durante la compilación de una instancia nueva.
  // Espera la petición real; fetch mantiene la revalidación indicada por cada recurso.
  await connection();
  const url = `${API_BASE}${path}`;
  const init: RequestInit & { next?: { revalidate?: number; tags?: string[] } } = {
    headers: {
      Accept: "application/json",
      ...(options.token ? { "x-preview-token": options.token } : {}),
    },
    cache: options.noStore ? "no-store" : undefined,
    next: options.noStore
      ? undefined
      : { revalidate: options.revalidate ?? 30, tags: options.tags ?? ["site"] },
  };

  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    throw new ApiError(503, `No pudimos conectar con la API: ${(error as Error).message}`);
  }

  if (!response.ok) {
    let message = `Error ${response.status}`;
    try {
      const body = (await response.json()) as { message?: string; error?: string };
      message = body.message || body.error || message;
    } catch {
      /* respuesta sin JSON */
    }
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as T;
}

export type ProductQuery = {
  q?: string;
  category?: string;
  brand?: string;
  gender?: Gender;
  ids?: string[];
  availability?: "all" | "in-stock";
  sort?: "curated" | "newest" | "price-asc" | "price-desc" | "name";
  page?: number;
  limit?: number;
  status?: ProductStatus;
};

function toQuery(params: Record<string, string | number | boolean | string[] | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "" || value === "all") continue;
    if (Array.isArray(value)) {
      if (value.length === 0) continue;
      search.set(key, value.join(","));
      continue;
    }
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export function getSitePayload(): Promise<SitePayload> {
  return apiFetch<SitePayload>("/api/site", { revalidate: 30, tags: ["site"] }).then((payload) =>
    payload.settings.brand.name === "Fragnifique" ? replaceLegacyBrand(payload) : payload,
  );
}

export function getPreviewPayload(token: string): Promise<SitePayload> {
  return apiFetch<SitePayload>(`/api/preview/site${toQuery({ token })}`, { noStore: true }).then((payload) =>
    payload.settings.brand.name === "Fragnifique" ? replaceLegacyBrand(payload) : payload,
  );
}

export function getProducts(query: ProductQuery = {}): Promise<Paginated<PublicProduct>> {
  return apiFetch<Paginated<PublicProduct>>(`/api/products${toQuery({ ...query, status: undefined })}`, {
    revalidate: 30,
    tags: ["catalog"],
  });
}

export function getProduct(
  slug: string,
): Promise<{ product: PublicProduct; related: PublicProduct[] } | null> {
  return apiFetch<{ product: PublicProduct; related: PublicProduct[] } | null>(
    `/api/products/${encodeURIComponent(slug)}`,
    { revalidate: 30, tags: ["catalog"] },
  ).catch((error) => {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  });
}

export type BrandItem = {
  id: string;
  name: string;
  slug: string;
  description: string;
  logo: string;
  featured: boolean;
  productCount: number;
};

export function getBrands(): Promise<BrandItem[]> {
  return apiFetch<BrandItem[]>("/api/brands", { revalidate: 60, tags: ["catalog"] });
}

export type CategoryItem = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  productCount?: number;
};

export function getCategories(): Promise<CategoryItem[]> {
  return apiFetch<CategoryItem[]>("/api/categories", { revalidate: 60, tags: ["catalog"] });
}

export type PagePayload = {
  id: string;
  slug: string;
  title: string;
  status: string;
  seoTitle: string;
  seoDescription: string;
  sections: SitePayload["sections"];
};

export function getPage(slug: string): Promise<PagePayload | null> {
  return apiFetch<PagePayload>(`/api/pages/${encodeURIComponent(slug)}`, {
    revalidate: 30,
    tags: ["site"],
  }).then((page) => (page ? replaceLegacyBrand(page) : page)).catch((error) => {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  });
}

export type PageListItem = { slug: string; title: string; updatedAt: string };

export function getPageList(): Promise<PageListItem[]> {
  return apiFetch<PageListItem[]>("/api/pages", { revalidate: 60, tags: ["site"] });
}
