import { apiServer } from "@/lib/api";
import { TaxonomyManager, type TaxonomyItem } from "@/components/taxonomy-manager";

export const dynamic = "force-dynamic";

export default async function BrandsPage() {
  const items = await apiServer<TaxonomyItem[]>("/api/admin/catalog/brands");
  return <TaxonomyManager kind="brand" initialItems={items} />;
}
