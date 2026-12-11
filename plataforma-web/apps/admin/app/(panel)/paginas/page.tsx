import { apiServer } from "@/lib/api";
import { PageManager } from "@/components/page-manager";

export const dynamic = "force-dynamic";

type PageRow = {
  id: string;
  title: string;
  slug: string;
  status: "published" | "draft";
  seoTitle: string;
  seoDescription: string;
};

export default async function PagesPage() {
  const data = await apiServer<{ pages: PageRow[] }>("/api/admin/content/pages");
  return (
    <PageManager
      initialPages={data.pages.map((page) => ({
        id: page.id,
        title: page.title,
        slug: page.slug,
        status: page.status,
        seoTitle: page.seoTitle,
        seoDescription: page.seoDescription,
      }))}
    />
  );
}
