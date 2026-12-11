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
      <section className="border-b border-line">
        <div className="shell pb-10 pt-12 md:pb-14 md:pt-16 lg:pb-8 lg:pt-9">
          <div className="flex items-center justify-between gap-4">
            <span className="eyebrow">Catálogo</span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
              {settingsPayload.stats.products} fragancias · {settingsPayload.stats.brands} casas
            </span>
          </div>
          <div className="mt-5 grid gap-5 md:grid-cols-[1.2fr_0.8fr] md:items-end lg:mt-3 lg:gap-4">
            <h1 className="display-lg max-w-[14ch] lg:text-[clamp(2.1rem,3.2vw,3.4rem)]">
              Encuentra tu <span className="italic-accent">firma.</span>
            </h1>
            <p className="lede md:pb-1 lg:text-base lg:leading-7">
              Explora por género, casa o disponibilidad. Si dudas entre dos, escríbenos y te orientamos.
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
