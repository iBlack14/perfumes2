import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { SectionDataMap } from "@atelier/shared";
import { Reveal } from "@/components/reveal";

export function CtaSection({ data }: { data: SectionDataMap["cta"] }) {
  return (
    <section className="bg-ink text-surface">
      <div className="shell relative overflow-hidden py-20 md:py-28">
        <div
          className="pointer-events-none absolute -right-24 top-1/2 h-[34rem] w-[34rem] -translate-y-1/2 rounded-full opacity-25 blur-3xl"
          style={{ background: "radial-gradient(circle, var(--accent), transparent 65%)" }}
          aria-hidden
        />
        <span
          className="pointer-events-none absolute -bottom-12 right-0 select-none font-display text-[clamp(7rem,12vw,12rem)] leading-none text-surface/[0.04]"
          aria-hidden
        >
          F
        </span>

        <Reveal className="relative max-w-3xl">
          <span className="eyebrow !text-surface/55">{data.eyebrow || "Asesoría"}</span>
          <h2 className="display-lg mt-5 !text-surface">{data.title}</h2>
          {data.text ? <p className="lede mt-6 !text-surface/65">{data.text}</p> : null}
          <Link href="/contacto" className="btn btn-accent mt-9">
            {data.buttonLabel}
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
