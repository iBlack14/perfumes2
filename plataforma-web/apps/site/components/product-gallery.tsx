"use client";

import { useState } from "react";
import Image from "next/image";
import clsx from "clsx";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [active, setActive] = useState(0);
  const gallery = images.length > 0 ? images : [];

  return (
    <div className="space-y-3">
      <div className="product-gallery-frame relative aspect-[4/5] overflow-hidden border border-line bg-surface-deep lg:aspect-square">
        <div className="absolute inset-5 border border-ink/[0.06]" aria-hidden />
        {gallery[active] ? (
          <Image
            src={gallery[active]}
            alt={name}
            fill
            priority
            sizes="(max-width: 1024px) 92vw, 44vw"
            className="object-contain p-8 mix-blend-multiply sm:p-12"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2">
            <span className="font-display text-7xl text-ink/15">{name.charAt(0)}</span>
            <span className="micro text-ink/35">Imagen en preparación</span>
          </div>
        )}
        <span className="absolute bottom-4 left-4 text-[9px] font-semibold uppercase tracking-[0.22em] text-ink/35">
          Oasis Perfúm
        </span>
      </div>

      {gallery.length > 1 ? (
        <div className="grid grid-cols-4 gap-2">
          {gallery.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setActive(index)}
              className={clsx(
                "relative aspect-square overflow-hidden border bg-surface-deep transition-colors",
                index === active ? "border-ink" : "border-line hover:border-ink/40",
              )}
              aria-label={`Ver imagen ${index + 1} de ${name}`}
              aria-pressed={index === active}
            >
              <Image
                src={image}
                alt={`${name} — vista ${index + 1}`}
                fill
                sizes="12vw"
                className="object-contain p-2 mix-blend-multiply"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
