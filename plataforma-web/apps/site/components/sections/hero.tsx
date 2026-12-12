"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { SectionDataMap, SitePayload } from "@atelier/shared";

type HeroData = SectionDataMap["hero"];

export function Hero({
  data,
  stats,
}: {
  data: HeroData;
  stats: SitePayload["stats"];
  index: number;
}) {
  const reduceMotion = useReducedMotion();
  const usesCatalogImage = data.image.startsWith("/media/products/");
  const heroImage = usesCatalogImage ? "/media/home/oasis-home-fragrance-v2.webp" : data.image;

  return (
    <section className="home-hero overflow-hidden">
      <div className="grid lg:min-h-[610px] lg:grid-cols-[0.92fr_1.08fr] xl:min-h-[680px]">
        <div className="home-hero-copy flex flex-col justify-center px-6 py-12 sm:px-12 sm:py-16 lg:px-[clamp(2.5rem,6.4vw,7rem)] lg:py-14">
          <div className="max-w-xl">
            <p className="home-hero-kicker">{data.eyebrow || "Perfumería de autor · Perú"}</p>
            <h1 className="home-hero-title mt-6 max-w-[12ch]">
              {data.title} {data.titleAccent ? <span>{data.titleAccent}</span> : null}
            </h1>
            {data.subtitle ? <p className="home-hero-description mt-5 max-w-[39ch]">{data.subtitle}</p> : null}

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link href={data.primaryCta.href} className="btn home-hero-primary">
                {data.primaryCta.label}
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.6} />
              </Link>
              {data.secondaryCta ? (
                <Link href={data.secondaryCta.href} className="home-hero-secondary">
                  {data.secondaryCta.label}
                </Link>
              ) : null}
            </div>

            {data.note ? <p className="home-hero-note mt-6">{data.note}</p> : null}
          </div>

          <dl className="home-hero-stats mt-10 grid max-w-md grid-cols-3 border-t border-white/20 pt-5 sm:mt-12">
            {[
              { label: "Fragancias", value: stats.products },
              { label: "Casas", value: stats.brands },
              { label: "Disponibles", value: stats.inStock },
            ].map((stat) => (
              <div key={stat.label} className="border-r border-white/20 px-3 first:pl-0 last:border-0 last:pr-0">
                <dt>{stat.label}</dt>
                <dd>{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="home-hero-visual relative min-h-[380px] sm:min-h-[480px] lg:min-h-0">
          <div className="home-hero-image-wash absolute inset-0" aria-hidden />
          {heroImage ? (
            <motion.div
              className="absolute inset-0"
              initial={reduceMotion ? false : { opacity: 0, scale: 1.025 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            >
              <Image
                src={heroImage}
                alt={usesCatalogImage ? "Una fragancia seleccionada por Oasis Perfúm" : data.title}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 56vw"
                className="home-hero-image object-contain p-0"
              />
            </motion.div>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-display text-8xl text-ink/15">O</span>
            </div>
          )}

          {data.productSlug && !usesCatalogImage ? (
            <Link href={`/producto/${data.productSlug}`} className="home-hero-product-link">
              <span>Descubre la fragancia</span>
              <ArrowUpRight className="h-4 w-4" strokeWidth={1.6} />
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
