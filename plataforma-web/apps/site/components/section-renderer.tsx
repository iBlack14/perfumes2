import type { PublicProduct, Section, SitePayload } from "@atelier/shared";
import type { CategoryItem } from "@/lib/api";
import { Hero } from "./sections/hero";
import { Marquee } from "./sections/marquee";
import { Categories } from "./sections/categories";
import { Featured } from "./sections/featured";
import { Editorial } from "./sections/editorial";
import { Bento } from "./sections/bento";
import { Testimonials } from "./sections/testimonials";
import { CtaSection } from "./sections/cta";
import { Faq } from "./sections/faq";
import { RichText } from "./sections/rich-text";

export type SectionContext = {
  categories: CategoryItem[];
  testimonials: SitePayload["testimonials"];
  featured: PublicProduct[];
  stats: SitePayload["stats"];
};

export function SectionRenderer({
  section,
  context,
}: {
  section: Section;
  context: SectionContext;
}) {
  switch (section.type) {
    case "hero":
      return <Hero data={section.data as never} stats={context.stats} index={section.sortOrder} />;
    case "marquee":
      return <Marquee data={section.data as never} />;
    case "categories":
      return <Categories data={section.data as never} categories={context.categories} />;
    case "featured": {
      const data = section.data as { productIds?: string[]; limit?: number };
      const ids = data.productIds ?? [];
      const selected =
        ids.length > 0
          ? ids
              .map((id) => context.featured.find((product) => product.id === id))
              .filter((product): product is PublicProduct => Boolean(product))
          : context.featured.slice(0, data.limit ?? 8);
      return <Featured data={section.data as never} products={selected} />;
    }
    case "editorial":
      return <Editorial data={section.data as never} />;
    case "bento":
      return <Bento data={section.data as never} />;
    case "testimonials":
      return <Testimonials data={section.data as never} testimonials={context.testimonials} />;
    case "cta":
      return <CtaSection data={section.data as never} />;
    case "faq":
      return <Faq data={section.data as never} />;
    case "richText":
      return <RichText data={section.data as never} />;
    default:
      return null;
  }
}

export function SectionList({
  sections,
  context,
}: {
  sections: Section[];
  context: SectionContext;
}) {
  return (
    <>
      {sections
        .filter((section) => section.visible)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((section) => (
          <SectionRenderer key={section.id} section={section} context={context} />
        ))}
    </>
  );
}
