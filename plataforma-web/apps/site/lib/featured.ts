import type { PublicProduct, Section } from "@atelier/shared";
import { getProducts } from "./api";

/**
 * Resuelve los productos de la sección destacada.
 * Si el editor eligió productos manualmente, los carga por id y respeta ese orden.
 * En caso contrario usa la curaduría automática que llega en el payload del sitio.
 */
export async function resolveFeatured(
  sections: Section[],
  fallback: PublicProduct[],
): Promise<PublicProduct[]> {
  const featured = sections.find((section) => section.type === "featured");
  if (!featured) return fallback;
  const data = featured.data as { productIds?: string[]; limit?: number };
  const ids = data.productIds ?? [];
  if (ids.length === 0) return fallback.slice(0, data.limit ?? 8);

  try {
    const result = await getProducts({ ids, limit: 12 });
    const byId = new Map(result.items.map((product) => [product.id, product]));
    return ids.map((id) => byId.get(id)).filter((product): product is PublicProduct => Boolean(product));
  } catch {
    return fallback;
  }
}
