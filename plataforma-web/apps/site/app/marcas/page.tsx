import type { Metadata } from "next";
import { getBrands, getSitePayload } from "@/lib/api";
import { BrandDirectory } from "@/components/brand-directory";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getSitePayload();
  return {
    title: "Marcas",
    description: `Casas de perfumería árabe y de diseñador disponibles en ${settings.brand.name}.`,
    alternates: { canonical: "/marcas" },
  };
}

export default async function BrandsPage() {
  const [brands, payload] = await Promise.all([getBrands(), getSitePayload()]);
  const featured = brands.filter((brand) => brand.featured).slice(0, 4);

  return (
    <>
      <section className="border-b border-line">
        <div className="shell pb-10 pt-12 md:pb-16 md:pt-16">
          <div className="flex items-center justify-between gap-4">
            <span className="eyebrow">Las casas</span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
              {payload.stats.brands} casas · {payload.stats.products} fragancias
            </span>
          </div>
          <div className="mt-5 grid gap-6 md:grid-cols-[1.2fr_0.8fr] md:items-end">
            <h1 className="display-lg max-w-[15ch]">
              Casas que <span className="italic-accent">elegimos.</span>
            </h1>
            <p className="lede md:pb-1">
              De las grandes casas árabes a los nombres de diseñador que todos reconocen. Cada una con una
              razón para estar aquí.
            </p>
          </div>

          {featured.length > 0 ? (
            <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((brand, index) => (
                <div key={brand.id} className="border border-line bg-surface-deep/30 p-5">
                  <span className="text-[9px] tabular-nums tracking-[0.18em] text-muted/70">
                    0{index + 1}
                  </span>
                  <p className="mt-2 font-display text-xl leading-tight tracking-tight">{brand.name}</p>
                  <p className="mt-1 text-[9.5px] uppercase tracking-[0.14em] text-muted">
                    {brand.productCount} fragancias
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <div className="shell py-10 md:py-14">
        <BrandDirectory brands={brands} />
      </div>
    </>
  );
}
