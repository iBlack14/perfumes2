import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPage, getSitePayload } from "@/lib/api";
import { resolveFeatured } from "@/lib/featured";
import { SectionList } from "@/components/section-renderer";

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage("nosotros");
  if (!page) return { title: "Nosotros" };
  return {
    title: page.seoTitle || page.title,
    description: page.seoDescription,
    alternates: { canonical: "/nosotros" },
  };
}

export default async function AboutPage() {
  const [page, payload] = await Promise.all([getPage("nosotros"), getSitePayload()]);
  if (!page) notFound();
  const featured = await resolveFeatured(page.sections, payload.featured);

  return (
    <SectionList
      sections={page.sections}
      context={{
        categories: payload.categories,
        testimonials: payload.testimonials,
        featured,
        stats: payload.stats,
      }}
    />
  );
}
