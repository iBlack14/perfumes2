import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { SectionDataMap } from "@atelier/shared";
import type { CategoryItem } from "@/lib/api";
import { Reveal, RevealStagger, StaggerItem } from "@/components/reveal";

export function Categories({
  data,
  categories,
}: {
  data: SectionDataMap["categories"];
  categories: CategoryItem[];
}) {
  if (categories.length === 0) return null;

  return (
    <section className="shell section-pad">
      <Reveal className="grid gap-6 md:grid-cols-[1fr_0.9fr] md:items-end">
        <div>
          <span className="eyebrow">{data.eyebrow || "Explora"}</span>
          <h2 className="display-lg mt-5 max-w-[16ch]">{data.title}</h2>
        </div>
        {data.description ? <p className="lede md:pb-2">{data.description}</p> : null}
      </Reveal>

      <RevealStagger className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category, index) => (
          <StaggerItem key={category.id}>
            <Link
              href={`/catalogo?genero=${encodeURIComponent(category.slug)}`}
              className="group relative block overflow-hidden border border-line"
            >
              <div className="relative aspect-[4/5] overflow-hidden bg-surface-deep">
                {category.image ? (
                  <Image
                    src={category.image}
                    alt={category.name}
                    fill
                    sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 32vw"
                    className="object-contain p-8 mix-blend-multiply transition-transform duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <span className="font-display text-6xl text-ink/15">{category.name.charAt(0)}</span>
                  </div>
                )}

                <span className="absolute left-4 top-4 text-[10px] font-semibold tabular-nums tracking-[0.2em] text-ink/45">
                  0{index + 1}
                </span>

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent p-5 pt-16 text-surface">
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <h3 className="font-display text-2xl tracking-tight">{category.name}</h3>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-surface/70">
                        {category.description}
                      </p>
                    </div>
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-surface/40 transition-colors group-hover:bg-surface group-hover:text-ink">
                      <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} />
                    </span>
                  </div>
                  <p className="mt-3 text-[9px] font-semibold uppercase tracking-[0.18em] text-surface/55">
                    {category.productCount ?? 0} fragancias
                  </p>
                </div>
              </div>
            </Link>
          </StaggerItem>
        ))}
      </RevealStagger>
    </section>
  );
}
