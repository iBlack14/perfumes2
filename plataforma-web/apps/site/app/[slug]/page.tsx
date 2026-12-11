import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPage, getSitePayload } from "@/lib/api";
import { resolveFeatured } from "@/lib/featured";
import { SectionList } from "@/components/section-renderer";

export const revalidate = 30;

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPage(slug);
  if (!page) return { title: "Página no encontrada" };

  return {
    title: page.seoTitle || page.title,
    description: page.seoDescription || undefined,
    alternates: { canonical: `/${page.slug}` },
    openGraph: {
      title: page.seoTitle || page.title,
      description: page.seoDescription || undefined,
      url: `/${page.slug}`,
      type: "article",
    },
  };
}

export default async function DynamicPage({ params }: { params: Params }) {
  const { slug } = await params;
  const [page, payload] = await Promise.all([getPage(slug), getSitePayload()]);
  if (!page || page.sections.length === 0) notFound();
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
