"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import type { Gender, Paginated, PublicProduct } from "@atelier/shared";
import { ProductCard } from "@/components/product-card";
import type { BrandItem, CategoryItem } from "@/lib/api";
import clsx from "clsx";

type SortOption = "curated" | "newest" | "price-asc" | "price-desc" | "name";

export type CatalogInitialQuery = {
  q: string;
  gender: Gender | "";
  brand: string;
  availability: "all" | "in-stock";
  sort: SortOption;
};

const GENDERS: Array<{ value: Gender | ""; label: string }> = [
  { value: "", label: "Todos" },
  { value: "hombre", label: "Hombre" },
  { value: "mujer", label: "Mujer" },
  { value: "unisex", label: "Unisex" },
];

const SORTS: Array<{ value: SortOption; label: string }> = [
  { value: "curated", label: "Curaduría" },
  { value: "newest", label: "Recientes" },
  { value: "price-asc", label: "Precio: menor" },
  { value: "price-desc", label: "Precio: mayor" },
  { value: "name", label: "Nombre A–Z" },
];

function buildQuery(query: CatalogInitialQuery, page: number): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.gender) params.set("gender", query.gender);
  if (query.brand) params.set("brand", query.brand);
  if (query.availability === "in-stock") params.set("availability", "in-stock");
  if (query.sort !== "curated") params.set("sort", query.sort);
  params.set("page", String(page));
  params.set("limit", "24");
  return params.toString();
}

function syncUrl(query: CatalogInitialQuery) {
  const params = new URLSearchParams(window.location.search);
  const mapping: Array<[string, string]> = [
    ["q", query.q],
    ["genero", query.gender],
    ["marca", query.brand],
    ["disponible", query.availability === "in-stock" ? "1" : ""],
    ["orden", query.sort === "curated" ? "" : query.sort],
  ];
  for (const [key, value] of mapping) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  const next = `${window.location.pathname}${params.toString() ? `?${params}` : ""}`;
  window.history.replaceState(null, "", next);
}

export function CatalogExplorer({
  initialQuery,
  initialData,
  brands,
  categories,
}: {
  initialQuery: CatalogInitialQuery;
  initialData: Paginated<PublicProduct>;
  brands: BrandItem[];
  categories: CategoryItem[];
}) {
  const [query, setQuery] = useState<CatalogInitialQuery>(initialQuery);
  const [search, setSearch] = useState(initialQuery.q);
  const [products, setProducts] = useState<PublicProduct[]>(initialData.items);
  const [page, setPage] = useState(initialData.page);
  const [total, setTotal] = useState(initialData.total);
  const [limit, setLimit] = useState(initialData.limit);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const firstRender = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  const fetchPage = useCallback(
    async (nextQuery: CatalogInitialQuery, nextPage: number) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/products?${buildQuery(nextQuery, nextPage)}`, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error("No pudimos cargar el catálogo");
        const data = (await response.json()) as Paginated<PublicProduct>;
        setProducts((current) => (nextPage === 1 ? data.items : [...current, ...data.items]));
        setPage(data.page);
        setTotal(data.total);
        setLimit(data.limit);
      } catch (fetchError) {
        if ((fetchError as Error).name !== "AbortError") {
          setError((fetchError as Error).message || "Error de conexión");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [],
  );

  // Debounce de busqueda y sincronizacion de URL/fetch al cambiar filtros.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      const next = { ...query, q: search.trim() };
      setQuery(next);
      syncUrl(next);
      void fetchPage(next, 1);
    }, 320);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, query.gender, query.brand, query.availability, query.sort]);

  const updateQuery = (patch: Partial<CatalogInitialQuery>) => {
    setQuery((current) => {
      const next = { ...current, ...patch };
      return next;
    });
  };

  const activeFilters = useMemo(
    () =>
      Boolean(query.q) ||
      Boolean(query.gender) ||
      Boolean(query.brand) ||
      query.availability === "in-stock" ||
      query.sort !== "curated",
    [query],
  );

  const reset = () => {
    setSearch("");
    const next: CatalogInitialQuery = {
      q: "",
      gender: "",
      brand: "",
      availability: "all",
      sort: "curated",
    };
    setQuery(next);
    syncUrl(next);
    void fetchPage(next, 1);
  };

  const hasMore = products.length < total;

  return (
    <div className="shell pb-24 lg:pb-16">
      <div className="sticky top-[64px] z-30 -mx-1 border-y border-line bg-surface/92 px-1 py-3 backdrop-blur-md md:top-[76px]">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:gap-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                strokeWidth={1.5}
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar fragancia o marca"
                className="h-11 w-full border border-line bg-surface pl-10 pr-10 text-sm outline-none transition-colors focus:border-ink xl:h-10"
                aria-label="Buscar fragancias"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center text-muted hover:text-ink"
                  aria-label="Limpiar búsqueda"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen((value) => !value)}
              className={clsx(
                "inline-flex h-11 items-center gap-2 border px-4 text-[10px] font-semibold uppercase tracking-[0.16em] transition-colors lg:hidden",
                filtersOpen ? "border-ink bg-ink text-surface" : "border-line",
              )}
              aria-expanded={filtersOpen}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
              Filtros
            </button>
          </div>

          <div
            className={clsx(
            "items-center justify-between gap-4 lg:flex xl:flex-1",
              filtersOpen ? "flex flex-col items-stretch" : "hidden",
            )}
          >
            <div className="flex flex-wrap items-center gap-1.5">
              {GENDERS.map((gender) => (
                <button
                  key={gender.value || "all"}
                  type="button"
                  onClick={() => updateQuery({ gender: gender.value })}
                  className={clsx(
                    "h-9 border px-4 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors",
                    query.gender === gender.value
                      ? "border-ink bg-ink text-surface"
                      : "border-line bg-transparent text-ink/65 hover:border-ink/40 hover:text-ink",
                  )}
                  aria-pressed={query.gender === gender.value}
                >
                  {gender.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={query.brand}
                onChange={(event) => updateQuery({ brand: event.target.value })}
                className="h-9 max-w-[13rem] border border-line bg-surface px-2 text-[11px] outline-none focus:border-ink"
                aria-label="Filtrar por marca"
              >
                <option value="">Todas las marcas</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.slug}>
                    {brand.name} ({brand.productCount})
                  </option>
                ))}
              </select>

              <select
                value={query.sort}
                onChange={(event) => updateQuery({ sort: event.target.value as SortOption })}
                className="h-9 border border-line bg-surface px-2 text-[11px] outline-none focus:border-ink"
                aria-label="Ordenar resultados"
              >
                {SORTS.map((sort) => (
                  <option key={sort.value} value={sort.value}>
                    {sort.label}
                  </option>
                ))}
              </select>

              <label className="inline-flex h-9 cursor-pointer items-center gap-2 border border-line px-3 text-[10px] font-semibold uppercase tracking-[0.12em]">
                <input
                  type="checkbox"
                  checked={query.availability === "in-stock"}
                  onChange={(event) =>
                    updateQuery({ availability: event.target.checked ? "in-stock" : "all" })
                  }
                  className="h-3.5 w-3.5 accent-[var(--ink)]"
                />
                Solo disponibles
              </label>

              {activeFilters ? (
                <button
                  type="button"
                  onClick={reset}
                  className="h-9 px-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-oxblood hover:underline"
                >
                  Limpiar
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-4">
        <p className="text-[10.5px] uppercase tracking-[0.16em] text-muted" aria-live="polite">
          {loading && products.length === 0
            ? "Cargando…"
            : `${total} ${total === 1 ? "fragancia" : "fragancias"}`}
        </p>
        {categories.length > 0 ? (
          <p className="hidden text-[10.5px] uppercase tracking-[0.16em] text-muted sm:block">
            {categories.map((category) => `${category.name} ${category.productCount ?? ""}`.trim()).join(" · ")}
          </p>
        ) : null}
      </div>

      {error ? (
        <div className="mt-8 border border-oxblood/30 bg-oxblood/5 p-5 text-sm text-oxblood">
          {error}.{" "}
          <button type="button" onClick={() => void fetchPage(query, 1)} className="underline">
            Reintentar
          </button>
        </div>
      ) : null}

      {products.length === 0 && !loading ? (
        <div className="mt-14 border border-line p-10 text-center">
          <p className="font-display text-2xl">No encontramos fragancias con esos filtros.</p>
          <p className="mt-2 text-sm text-muted">Prueba con otra marca, género o término de búsqueda.</p>
          <button type="button" onClick={reset} className="btn btn-ghost mt-6">
            Ver todo el catálogo
          </button>
        </div>
      ) : (
        <div
          className={clsx(
            "catalog-grid mt-6 grid grid-cols-2 gap-x-4 gap-y-10 transition-opacity sm:gap-x-6 lg:grid-cols-3 lg:gap-y-8 xl:grid-cols-4",
            loading && products.length > 0 ? "opacity-60" : "opacity-100",
          )}
        >
          {products.map((product, index) => (
            <ProductCard key={`${product.id}-${index}`} product={product} priority={index < 4} />
          ))}
        </div>
      )}

      {hasMore ? (
        <div className="mt-12 flex justify-center">
          <button
            type="button"
            className="btn btn-ghost min-w-52"
            onClick={() => void fetchPage(query, page + 1)}
            disabled={loading}
          >
            {loading ? "Cargando…" : `Cargar más (${total - products.length})`}
          </button>
        </div>
      ) : null}

      {loading && products.length === 0 ? (
        <div className="catalog-grid mt-6 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3 lg:gap-y-8 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="animate-pulse">
              <div className="aspect-[4/5] bg-surface-deep" />
              <div className="mt-4 h-2 w-16 bg-surface-deep" />
              <div className="mt-2 h-4 w-3/4 bg-surface-deep" />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
