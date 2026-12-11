import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { SectionDataMap } from "@atelier/shared";
import { Reveal } from "@/components/reveal";

export function Editorial({ data }: { data: SectionDataMap["editorial"] }) {
  return (
    <section className="shell section-pad">
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
        <Reveal className="lg:col-span-5">
          <div className="relative aspect-[4/5] overflow-hidden border border-line bg-surface-deep">
            {data.image ? (
              <Image
                src={data.image}
                alt={data.title}
                fill
                sizes="(max-width: 1024px) 90vw, 40vw"
                className="object-contain p-8 mix-blend-multiply"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <span className="font-display text-7xl text-ink/15">F</span>
              </div>
            )}
            <div className="absolute inset-4 border border-ink/[0.06]" aria-hidden />
            <span className="absolute bottom-4 left-4 text-[9px] font-semibold uppercase tracking-[0.2em] text-ink/40">
              Est. {new Date().getFullYear()}
            </span>
          </div>
        </Reveal>

        <div className="flex flex-col justify-center lg:col-span-6 lg:col-start-7">
          <Reveal>
            <span className="eyebrow">{data.eyebrow || "El criterio"}</span>
            <h2 className="display-lg mt-5 max-w-[18ch]">{data.title}</h2>
          </Reveal>

          <Reveal delay={0.08} className="mt-7 space-y-5">
            {data.paragraphs.map((paragraph) => (
              <p key={paragraph.slice(0, 40)} className="text-[15px] leading-relaxed text-ink-soft">
                {paragraph}
              </p>
            ))}
          </Reveal>

          {data.quote ? (
            <Reveal delay={0.14} className="mt-9 border-l border-accent pl-6">
              <blockquote className="font-display text-2xl leading-snug tracking-tight md:text-[1.7rem]">
                “{data.quote}”
              </blockquote>
              {data.signature ? (
                <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
                  {data.signature}
                </p>
              ) : null}
            </Reveal>
          ) : null}

          <Reveal delay={0.18} className="mt-8">
            <Link
              href="/nosotros"
              className="link-line text-[10.5px] font-semibold uppercase tracking-[0.18em]"
            >
              Conoce la casa
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} />
            </Link>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
