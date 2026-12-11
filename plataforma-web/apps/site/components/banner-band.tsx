import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { SitePayload } from "@atelier/shared";

export function BannerBand({ banners }: { banners: SitePayload["banners"] }) {
  if (banners.length === 0) return null;

  return (
    <section className="shell section-pad-sm" aria-label="Promociones">
      <div className="space-y-4">
        {banners.map((banner, index) => (
          <article
            key={banner.id}
            className="grid overflow-hidden border border-line bg-ink text-surface md:grid-cols-2"
          >
            <div className={`relative min-h-[15rem] md:min-h-[22rem] ${index % 2 === 1 ? "md:order-2" : ""}`}>
              {banner.image ? (
                <Image
                  src={banner.image}
                  alt={banner.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(169,138,91,0.35),transparent_65%)]" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent" />
            </div>

            <div className="flex flex-col justify-center gap-4 p-6 md:p-10">
              {banner.eyebrow ? (
                <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-accent">{banner.eyebrow}</p>
              ) : null}
              <h2 className="font-display text-[clamp(1.7rem,3.2vw,2.6rem)] leading-[1.06] tracking-tight">
                {banner.title}
              </h2>
              {banner.subtitle ? (
                <p className="max-w-[44ch] text-[13.5px] leading-relaxed text-surface/65">{banner.subtitle}</p>
              ) : null}
              {banner.ctaLabel && banner.ctaHref ? (
                <div className="pt-1">
                  <Link href={banner.ctaHref} className="btn btn-accent">
                    {banner.ctaLabel}
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                  </Link>
                </div>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
