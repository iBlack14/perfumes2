import { apiServer } from "@/lib/api";
import { TaxonomyManager, type TaxonomyItem } from "@/components/taxonomy-manager";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const items = await apiServer<TaxonomyItem[]>("/api/admin/catalog/categories");
  return <TaxonomyManager kind="category" initialItems={items} />;
}
