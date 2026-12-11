import type { SectionDataMap } from "@atelier/shared";

export function Marquee({ data }: { data: SectionDataMap["marquee"] }) {
  const items = [...data.items, ...data.items];
  return (
    <section className="marquee overflow-hidden border-b border-line bg-surface-deep/40">
      <div className="py-5">
        <div className="marquee-track items-center gap-10" aria-hidden>
          {items.map((item, index) => (
            <span key={`${item}-${index}`} className="flex items-center gap-10 whitespace-nowrap">
              <span className="font-display text-xl uppercase tracking-[0.08em] text-ink/70 sm:text-2xl">
                {item}
              </span>
              <span className="h-1 w-1 rotate-45 bg-accent/70" />
            </span>
          ))}
        </div>
        <p className="sr-only">{data.items.join(", ")}</p>
      </div>
    </section>
  );
}
