import { apiServer } from "@/lib/api";
import { SectionEditor } from "@/components/sections/section-editor";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

type AdminSection = Parameters<typeof SectionEditor>[0]["initialSections"][number];

export default async function ContentPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const raw = Array.isArray(params.page) ? params.page[0] : params.page;
  const pageSlug = raw?.trim() || "home";

  const [sectionsData, pagesData] = await Promise.all([
    apiServer<{ sections: AdminSection[] }>(`/api/admin/content/sections?page=${encodeURIComponent(pageSlug)}`),
    apiServer<{ pages: Array<{ slug: string; title: string; status: string }> }>("/api/admin/content/pages"),
  ]);

  return (
    <SectionEditor
      initialSections={sectionsData.sections}
      pageSlug={pageSlug}
      pages={pagesData.pages.map((page) => ({ slug: page.slug, title: page.title, status: page.status }))}
    />
  );
}
