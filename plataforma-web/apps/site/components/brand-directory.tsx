"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Search } from "lucide-react";
import type { BrandItem } from "@/lib/api";

export function BrandDirectory({ brands }: { brands: BrandItem[] }) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return brands;
    return brands.filter((brand) => brand.name.toLowerCase().includes(term));
  }, [brands, search]);

  const groups = useMemo(() => {
    const map = new Map<string, BrandItem[]>();
    for (const brand of filtered) {
      const letter = brand.name
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .charAt(0)
        .toUpperCase();
      const key = /[A-Z]/.test(letter) ? letter : "#";
      map.set(key, [...(map.get(key) ?? []), brand]);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  return (
    <div>
      <div className="flex flex-col gap-3 border-b border-line pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            strokeWidth={1.5}
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar una casa"
            className="h-11 w-full border border-line bg-transparent pl-10 pr-4 text-sm outline-none focus:border-ink"
            aria-label="Buscar marca"
          />
        </div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
          {filtered.length} {filtered.length === 1 ? "casa" : "casas"}
        </p>
      </div>

      {groups.length === 0 ? (
        <p className="py-16 text-center font-display text-2xl">No encontramos esa casa.</p>
      ) : (
        <div className="mt-8 space-y-12">
          {groups.map(([letter, items]) => (
            <section key={letter} className="grid gap-5 md:grid-cols-[3rem_1fr]">
              <div className="md:sticky md:top-28 md:self-start">
                <span className="font-display text-3xl text-accent">{letter}</span>
              </div>
              <div className="grid gap-x-8 gap-y-0 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((brand, index) => (
                  <Link
                    key={brand.id}
                    href={`/catalogo?marca=${encodeURIComponent(brand.slug)}`}
                    className="group flex items-baseline justify-between gap-4 border-b border-line py-4 transition-colors hover:border-ink/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-display text-[1.15rem] tracking-tight transition-transform duration-300 group-hover:translate-x-0.5">
                        {brand.name}
                      </p>
                      <p className="mt-0.5 text-[9.5px] uppercase tracking-[0.14em] text-muted">
                        {brand.productCount} {brand.productCount === 1 ? "fragancia" : "fragancias"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] tabular-nums text-muted/60">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 text-muted transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
                        strokeWidth={1.5}
                      />
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
