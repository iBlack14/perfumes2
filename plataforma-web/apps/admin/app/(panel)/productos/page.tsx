import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ExternalLink, Plus, Search } from "lucide-react";
import type { Paginated, PublicProduct } from "@atelier/shared";
import { apiServer } from "@/lib/api";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

type AdminProduct = PublicProduct & { sku: string; sourceId: string };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = one(params.q);
  const status = one(params.status) || "all";
  const page = Math.max(1, Number(one(params.page)) || 1);

  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (status !== "all") query.set("status", status);
  query.set("page", String(page));
  query.set("limit", "24");

  let data: Paginated<AdminProduct> | null = null;
  let error = "";
  try {
    data = await apiServer<Paginated<AdminProduct>>(`/api/admin/catalog/products?${query}`);
  } catch (loadError) {
    error = (loadError as Error).message;
  }

  const statuses = [
    { value: "all", label: "Todos" },
    { value: "published", label: "Publicados" },
    { value: "draft", label: "Borradores" },
    { value: "archived", label: "Archivados" },
  ];

  function pageHref(next: number) {
    const nextQuery = new URLSearchParams();
    if (q) nextQuery.set("q", q);
    if (status !== "all") nextQuery.set("status", status);
    nextQuery.set("page", String(next));
    return `/productos?${nextQuery}`;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catálogo"
        title="Productos"
        description="Gestiona precios, stock, variantes, imágenes y visibilidad de cada fragancia."
        actions={
          <Link href="/productos/nuevo" className="admin-btn admin-btn-primary">
            <Plus className="h-3.5 w-3.5" /> Nuevo producto
          </Link>
        }
      />

      <Panel>
        <form method="GET" className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={1.5} />
            <input
              name="q"
              defaultValue={q}
              placeholder="Buscar por nombre de producto"
              className="admin-input pl-10"
              aria-label="Buscar productos"
            />
          </div>
          <select name="status" defaultValue={status} className="admin-input sm:w-48" aria-label="Estado">
            {statuses.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <button type="submit" className="admin-btn admin-btn-primary">
            Filtrar
          </button>
          {q || status !== "all" ? (
            <Link href="/productos" className="admin-btn">
              Limpiar
            </Link>
          ) : null}
        </form>

        {error ? (
          <p className="p-6 text-[12.5px] text-oxblood">{error}</p>
        ) : !data || data.items.length === 0 ? (
          <p className="px-4 py-12 text-center text-[12.5px] text-muted">
            No hay productos que coincidan con el filtro.
          </p>
        ) : (
          <>
            <div className="admin-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Marca</th>
                    <th>Precio</th>
                    <th>Stock</th>
                    <th>Estado</th>
                    <th>Destacado</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="relative h-11 w-9 shrink-0 overflow-hidden border border-line bg-surface">
                            {product.images[0] ? (
                              <Image src={product.images[0]} alt="" fill sizes="36px" className="object-contain p-0.5" />
                            ) : null}
                          </div>
                          <div className="min-w-0">
                            <Link href={`/productos/${product.id}`} className="line-clamp-1 font-medium hover:underline">
                              {product.name}
                            </Link>
                            <p className="text-[10px] uppercase tracking-[0.1em] text-muted">
                              {product.variants.length} variantes · {product.gender}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap text-[12px]">{product.brand.name}</td>
                      <td className="whitespace-nowrap tabular-nums">
                        {formatPrice(product.priceCents ?? product.variants[0]?.priceCents ?? null)}
                      </td>
                      <td>
                        <span className={product.stock === 0 ? "font-semibold text-oxblood" : "tabular-nums"}>
                          {product.stock}
                        </span>
                      </td>
                      <td>
                        <Badge status={product.status} />
                      </td>
                      <td>
                        {product.featured ? (
                          <span className="admin-badge border-brass/40 bg-brass/10 text-[#7a5c2e]">Sí</span>
                        ) : (
                          <span className="text-[11px] text-muted">—</span>
                        )}
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1.5">
                          <a
                            href={`${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/producto/${product.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="admin-btn admin-btn-xs"
                            title="Ver en el sitio"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                          <Link href={`/productos/${product.id}`} className="admin-btn admin-btn-xs">
                            Editar
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
              <p className="text-[11px] text-muted">
                {data.total} productos · página {data.page} de {data.totalPages}
              </p>
              <div className="flex gap-2">
                <Link
                  href={pageHref(Math.max(1, data.page - 1))}
                  aria-disabled={data.page <= 1}
                  className={`admin-btn admin-btn-xs ${data.page <= 1 ? "pointer-events-none opacity-40" : ""}`}
                >
                  <ChevronLeft className="h-3 w-3" /> Anterior
                </Link>
                <Link
                  href={pageHref(Math.min(data.totalPages, data.page + 1))}
                  aria-disabled={data.page >= data.totalPages}
                  className={`admin-btn admin-btn-xs ${data.page >= data.totalPages ? "pointer-events-none opacity-40" : ""}`}
                >
                  Siguiente <ChevronRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </>
        )}
      </Panel>
    </div>
  );
}
