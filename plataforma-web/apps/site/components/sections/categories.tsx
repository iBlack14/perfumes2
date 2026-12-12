import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { SectionDataMap } from "@atelier/shared";
import type { CategoryItem } from "@/lib/api";
import { Reveal, RevealStagger, StaggerItem } from "@/components/reveal";

const CATEGORY_SHOWCASE_IMAGES: Record<string, string> = {
  hombre: "/media/products/a4380f5e3cc953c426d4-7e5aebef.webp",
  mujer: "/media/products/4cf414787ec4be68d46d-5f2a59ba.webp",
  unisex: "/media/products/1a6629270f58f1afd413-e4aaf00c.webp",
};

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
      <Reveal className="grid gap-4 md:grid-cols-[1fr_0.75fr] md:items-end">
        <div>
          <span className="eyebrow">{data.eyebrow || "Explora"}</span>
          <h2 className="display-lg mt-4 max-w-[16ch]">{data.title}</h2>
        </div>
        {data.description ? <p className="max-w-md text-sm leading-relaxed text-muted md:pb-1">{data.description}</p> : null}
      </Reveal>

      <RevealStagger className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {categories.map((category) => {
          // Prefer clean product photography; the source catalog art has note and dupe labels.
          const cleanImage = category.image.startsWith("/media/products/")
            ? CATEGORY_SHOWCASE_IMAGES[category.slug] ?? category.image
            : category.image;

          return (
            <StaggerItem key={category.id}>
              <Link href={`/catalogo?genero=${encodeURIComponent(category.slug)}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden bg-white">
                  {cleanImage ? (
                    <Image
                      src={cleanImage}
                      alt={category.name}
                      fill
                      sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 32vw"
                      className="object-contain p-2 transition-transform duration-700 ease-out group-hover:scale-[1.025]"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <span className="font-display text-6xl text-ink/15">{category.name.charAt(0)}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4 border-b border-line py-3.5">
                  <div>
                    <h3 className="font-display text-[1.45rem] leading-none tracking-tight">{category.name}</h3>
                    <p className="mt-1.5 text-xs text-muted">
                      {category.productCount ?? 0} {category.productCount === 1 ? "fragancia" : "fragancias"}
                    </p>
                  </div>
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-surface">
                    <ArrowUpRight className="h-4 w-4" strokeWidth={1.6} />
                  </span>
                </div>
                {category.description ? (
                  <p className="mt-2 max-w-[40ch] text-[12px] leading-relaxed text-muted">{category.description}</p>
                ) : null}
              </Link>
            </StaggerItem>
          );
        })}
      </RevealStagger>
    </section>
  );
}
