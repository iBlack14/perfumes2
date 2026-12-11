import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { SectionDataMap, PublicProduct } from "@atelier/shared";
import { ProductCard } from "@/components/product-card";
import { Reveal, RevealStagger, StaggerItem } from "@/components/reveal";

export function Featured({
  data,
  products,
}: {
  data: SectionDataMap["featured"];
  products: PublicProduct[];
}) {
  if (products.length === 0) return null;

  return (
    <section className="border-y border-line bg-surface-deep/30">
      <div className="shell section-pad">
        <Reveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="eyebrow">{data.eyebrow || "Selección"}</span>
            <h2 className="display-lg mt-5 max-w-[15ch]">{data.title}</h2>
            {data.description ? (
              <p className="lede mt-5 max-w-xl md:mt-6">{data.description}</p>
            ) : null}
          </div>
          <Link
            href="/catalogo"
            className="link-line shrink-0 text-[10.5px] font-semibold uppercase tracking-[0.18em]"
          >
            Ver catálogo completo
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.6} />
          </Link>
        </Reveal>

        <RevealStagger className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">
          {products.map((product, index) => (
            <StaggerItem key={product.id}>
              <ProductCard product={product} index={index} priority={index < 2} />
            </StaggerItem>
          ))}
        </RevealStagger>
      </div>
    </section>
  );
}
