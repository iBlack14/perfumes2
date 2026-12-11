"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowDownRight, ArrowUpRight, Sparkles } from "lucide-react";
import type { SectionDataMap, SitePayload } from "@atelier/shared";

type HeroData = SectionDataMap["hero"];

export function Hero({
  data,
  stats,
  index,
}: {
  data: HeroData;
  stats: SitePayload["stats"];
  index: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], [0, 110]);
  const titleY = useTransform(scrollYProgress, [0, 1], [0, -40]);
  const fade = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);

  return (
    <section ref={ref} className="relative overflow-hidden border-b border-line">
      <div className="shell grid gap-12 pb-14 pt-10 md:pb-16 lg:grid-cols-12 lg:gap-10 lg:pb-20 lg:pt-14">
        <motion.div
          className="relative z-10 flex flex-col justify-between lg:col-span-7 lg:pr-8"
          style={reduce ? undefined : { opacity: fade }}
        >
          <div>
            <div className="flex items-center justify-between gap-4">
              <span className="eyebrow">{data.eyebrow || "Perfumería de autor"}</span>
              <span className="text-[10px] font-semibold tabular-nums tracking-[0.2em] text-muted">
                {String(index + 1).padStart(2, "0")} / 08
              </span>
            </div>

            <motion.h1
              className="display-xl mt-7 max-w-[13ch]"
              style={reduce ? undefined : { y: titleY }}
            >
              {data.title}{" "}
              {data.titleAccent ? <span className="italic-accent">{data.titleAccent}</span> : null}
            </motion.h1>

            {data.subtitle ? <p className="lede mt-7 max-w-lg">{data.subtitle}</p> : null}
          </div>

          <div className="mt-10 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <Link href={data.primaryCta.href} className="btn btn-ink">
                {data.primaryCta.label}
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
              </Link>
              {data.secondaryCta ? (
                <Link href={data.secondaryCta.href} className="btn btn-ghost">
                  {data.secondaryCta.label}
                </Link>
              ) : null}
            </div>

            {data.note ? (
              <p className="flex items-center gap-2 text-[10.5px] uppercase tracking-[0.18em] text-muted">
                <Sparkles className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} />
                {data.note}
              </p>
            ) : null}
          </div>
        </motion.div>

        <div className="relative lg:col-span-5">
          <motion.div
            className="relative"
            style={reduce ? undefined : { y: imageY }}
          >
            <div className="relative aspect-[4/5] overflow-hidden border border-line bg-surface-deep">
              <div className="absolute inset-4 border border-ink/[0.06]" aria-hidden />
              {data.image ? (
                <Image
                  src={data.image}
                  alt={data.title}
                  fill
                  preload
                  fetchPriority="high"
                  sizes="(max-width: 1024px) 90vw, 38vw"
                  className="object-contain p-6 mix-blend-multiply sm:p-10"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <span className="font-display text-7xl text-ink/15">F</span>
                </div>
              )}

              <div className="absolute left-4 top-4 flex items-center gap-2 bg-surface/70 px-2.5 py-1.5 backdrop-blur">
                <span className="h-1 w-1 rounded-full bg-accent" />
                <span className="text-[8.5px] font-semibold uppercase tracking-[0.22em] text-ink/70">
                  Archivo olfativo · N° {String(index + 1).padStart(2, "0")}
                </span>
              </div>

              <span
                className="absolute -left-7 top-1/2 hidden -translate-y-1/2 -rotate-90 text-[8.5px] font-semibold uppercase tracking-[0.34em] text-ink/40 lg:block"
                aria-hidden
              >
                Curaduría · Carácter · Estela
              </span>

              {data.productSlug ? (
                <Link
                  href={`/producto/${data.productSlug}`}
                  className="group absolute inset-x-4 bottom-4 flex items-center justify-between gap-4 border-t border-ink/10 bg-surface/75 px-3 py-3 backdrop-blur"
                >
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.2em]">
                    Ver la fragancia
                  </span>
                  <ArrowDownRight
                    className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
                    strokeWidth={1.5}
                  />
                </Link>
              ) : null}
            </div>
          </motion.div>
        </div>
      </div>

      <div className="shell border-t border-line">
        <dl className="grid grid-cols-3 divide-x divide-line">
          {[
            { label: "Fragancias", value: stats.products },
            { label: "Casas", value: stats.brands },
            { label: "Disponibles", value: stats.inStock },
          ].map((stat) => (
            <div key={stat.label} className="px-4 py-5 first:pl-0 last:pr-0 sm:px-8">
              <dd className="font-display text-2xl tabular-nums tracking-tight sm:text-3xl">
                {stat.value}
              </dd>
              <dt className="mt-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-muted">
                {stat.label}
              </dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
