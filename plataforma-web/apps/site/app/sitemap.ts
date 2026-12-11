import type { MetadataRoute } from "next";
import { getBrands, getPageList, getProducts } from "@/lib/api";

const base = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

const RESERVED = ["home", "nosotros", "catalogo", "producto", "marcas", "contacto", "carrito", "preview"];

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/catalogo`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/marcas`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/nosotros`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/contacto`, changeFrequency: "monthly", priority: 0.6 },
  ];

  try {
    const brands = await getBrands();
    const brandRoutes: MetadataRoute.Sitemap = brands.map((brand) => ({
      url: `${base}/catalogo?marca=${encodeURIComponent(brand.slug)}`,
      changeFrequency: "weekly",
      priority: 0.5,
    }));

    const productRoutes: MetadataRoute.Sitemap = [];
    const first = await getProducts({ limit: 48, page: 1 });
    const pages = Math.min(first.totalPages, 20);
    const append = (items: typeof first.items) => {
      for (const product of items) {
        productRoutes.push({
          url: `${base}/producto/${product.slug}`,
          lastModified: product.createdAt,
          changeFrequency: "weekly",
          priority: 0.6,
        });
      }
    };
    append(first.items);

    for (let page = 2; page <= pages; page += 1) {
      const next = await getProducts({ limit: 48, page });
      append(next.items);
    }

    const pageList = await getPageList();
    const pageRoutes: MetadataRoute.Sitemap = pageList
      .filter((page) => !RESERVED.includes(page.slug))
      .map((page) => ({
        url: `${base}/${page.slug}`,
        lastModified: page.updatedAt,
        changeFrequency: "monthly",
        priority: 0.5,
      }));

    return [...staticRoutes, ...pageRoutes, ...brandRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
