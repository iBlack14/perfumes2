import type { Metadata } from "next";
import type { Gender } from "@atelier/shared";
import { getBrands, getCategories, getProducts, getSitePayload } from "@/lib/api";
import { CatalogExplorer, type CatalogInitialQuery } from "@/components/catalog-explorer";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const SORTS = new Set(["curated", "newest", "price-asc", "price-desc", "name"]);
const GENDERS = new Set(["hombre", "mujer", "unisex", "nino"]);

function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSitePayload();
  return {
    title: "Catálogo",
    description: settings.seo.description,
    alternates: { canonical: "/catalogo" },
  };
}

export default async function CatalogPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  const rawGender = one(params.genero);
  const gender = (GENDERS.has(rawGender) ? rawGender : "") as Gender | "";
  const rawSort = one(params.orden);
  const sort = (SORTS.has(rawSort) ? rawSort : "curated") as CatalogInitialQuery["sort"];

  const query: CatalogInitialQuery = {
    q: one(params.q).trim().slice(0, 120),
    gender,
    brand: one(params.marca).trim().slice(0, 120),
    availability: one(params.disponible) === "1" ? "in-stock" : "all",
    sort,
  };

  const [settingsPayload, brands, categories, initialData] = await Promise.all([
    getSitePayload(),
    getBrands(),
    getCategories(),
    getProducts({
      q: query.q || undefined,
      gender: gender || undefined,
      brand: query.brand || undefined,
      availability: query.availability,
      sort: query.sort,
      page: 1,
      limit: 24,
    }),
  ]);

  return (
    <>
      <section>
        <div className="shell pb-8 pt-9 md:pb-10 md:pt-12 lg:pb-7 lg:pt-8">
          <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
            <h1 className="catalog-heading display-lg max-w-[14ch]">
              Encuentra tu firma.
            </h1>
            <p className="max-w-sm text-sm leading-relaxed text-muted md:pb-1">
              Explora {settingsPayload.stats.products} fragancias de {settingsPayload.stats.brands} casas. Si
              necesitas ayuda para elegir, escríbenos.
            </p>
          </div>
        </div>
      </section>

      <div className="pt-6">
        <CatalogExplorer
          initialQuery={query}
          initialData={initialData}
          brands={brands}
          categories={categories}
        />
      </div>
    </>
  );
}
