import Link from "next/link";
import { getSitePayload } from "@/lib/api";
import { resolveFeatured } from "@/lib/featured";
import { SectionList } from "@/components/section-renderer";
import { BannerBand } from "@/components/banner-band";
import { ArrowUpRight } from "lucide-react";

export const revalidate = 30;

export default async function HomePage() {
  const payload = await getSitePayload();
  const featured = await resolveFeatured(payload.sections, payload.featured);

  if (payload.sections.length === 0) {
    return (
      <section className="shell section-pad">
        <span className="eyebrow">Archivo olfativo</span>
        <h1 className="display-xl mt-6 max-w-[14ch]">
          Perfumería con <span className="italic-accent">criterio.</span>
        </h1>
        <p className="lede mt-6">
          El contenido del sitio aún no está publicado. Ingresa al panel administrativo para configurar la
          portada y el catálogo.
        </p>
        <Link href="/catalogo" className="btn btn-ink mt-8">
          Explorar catálogo
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
        </Link>
      </section>
    );
  }

  return (
    <>
      <SectionList
        sections={payload.sections}
        context={{
          categories: payload.categories,
          testimonials: payload.testimonials,
          featured,
          stats: payload.stats,
        }}
      />
      <BannerBand banners={payload.banners} />
    </>
  );
}
