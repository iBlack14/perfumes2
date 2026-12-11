import { apiServer } from "@/lib/api";
import { ProductForm } from "@/components/product-form";

export const dynamic = "force-dynamic";

type Brand = { id: string; name: string };
type Category = { id: string; name: string };

export default async function NewProductPage() {
  const [brands, categories] = await Promise.all([
    apiServer<Brand[]>("/api/admin/catalog/brands"),
    apiServer<Category[]>("/api/admin/catalog/categories"),
  ]);

  return <ProductForm brands={brands} categories={categories} />;
}
