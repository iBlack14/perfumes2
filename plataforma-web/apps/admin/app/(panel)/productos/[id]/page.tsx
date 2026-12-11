import { notFound } from "next/navigation";
import { apiServer, AdminApiError } from "@/lib/api";
import { ProductForm } from "@/components/product-form";
import type { PublicProduct } from "@atelier/shared";

export const dynamic = "force-dynamic";

type AdminProduct = PublicProduct & { sku: string; sourceId: string };
type Brand = { id: string; name: string };
type Category = { id: string; name: string };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  let data: { product: AdminProduct };
  try {
    data = await apiServer<{ product: AdminProduct }>(`/api/admin/catalog/products/${id}`);
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 404) notFound();
    throw error;
  }

  const [brands, categories] = await Promise.all([
    apiServer<Brand[]>("/api/admin/catalog/brands"),
    apiServer<Category[]>("/api/admin/catalog/categories"),
  ]);

  return <ProductForm product={data.product} brands={brands} categories={categories} />;
}
