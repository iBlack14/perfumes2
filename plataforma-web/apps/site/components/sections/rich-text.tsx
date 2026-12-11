import Image from "next/image";
import type { SectionDataMap } from "@atelier/shared";

export function RichText({ data }: { data: SectionDataMap["richText"] }) {
  return (
    <article className="shell section-pad">
      <div className="mx-auto max-w-3xl">
        <h1 className="display-lg max-w-[20ch]">{data.title}</h1>
        <div className="mt-10 space-y-6">
          {data.blocks.map((block, index) => {
            if (block.type === "h2") {
              return (
                <h2 key={index} className="display-md pt-6">
                  {block.text}
                </h2>
              );
            }
            if (block.type === "quote") {
              return (
                <blockquote
                  key={index}
                  className="border-l border-accent py-2 pl-6 font-display text-2xl leading-snug tracking-tight md:text-3xl"
                >
                  “{block.text}”
                </blockquote>
              );
            }
            if (block.type === "image") {
              return (
                <figure key={index} className="py-4">
                  <div className="relative aspect-[16/10] overflow-hidden border border-line bg-surface-deep">
                    <Image
                      src={block.src}
                      alt={block.alt || data.title}
                      fill
                      sizes="(max-width: 768px) 90vw, 60vw"
                      className="object-contain p-6 mix-blend-multiply"
                    />
                  </div>
                  {block.alt ? (
                    <figcaption className="mt-2 text-[10px] uppercase tracking-[0.16em] text-muted">
                      {block.alt}
                    </figcaption>
                  ) : null}
                </figure>
              );
            }
            return (
              <p key={index} className="text-[15.5px] leading-relaxed text-ink-soft">
                {block.text}
              </p>
            );
          })}
        </div>
      </div>
    </article>
  );
}
