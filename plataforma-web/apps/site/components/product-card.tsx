"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check, Plus } from "lucide-react";
import type { PublicProduct } from "@atelier/shared";
import { useCart } from "@/lib/cart";
import { formatPrice, GENDER_LABELS, productMeta } from "@/lib/format";
import clsx from "clsx";

export function effectiveOffer(product: PublicProduct) {
  const variant = product.variants.find((item) => item.stock > 0) ?? product.variants[0];
  if (variant) {
    return {
      variantId: variant.id,
      variantName: variant.name,
      priceCents: variant.priceCents,
      stock: variant.stock,
    };
  }
  return {
    variantId: null,
    variantName: null,
    priceCents: product.priceCents,
    stock: product.stock,
  };
}

export function ProductCard({
  product,
  priority = false,
  index,
}: {
  product: PublicProduct;
  priority?: boolean;
  index?: number;
}) {
  const { add } = useCart();
  const [added, setAdded] = useState(false);
  const offer = effectiveOffer(product);
  const soldOut = offer.stock <= 0;
  const lowStock = offer.stock > 0 && offer.stock <= 3;
  const canBuy = !soldOut && offer.priceCents !== null;

  const handleAdd = () => {
    if (!canBuy || offer.priceCents === null) return;
    add({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand.name,
      image: product.images[0] ?? "",
      priceCents: offer.priceCents,
      variantId: offer.variantId,
      variantName: offer.variantName,
      maxStock: offer.stock,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  };

  return (
    <article className="product-card group relative flex h-full flex-col">
      <div className="product-frame relative lg:aspect-square">
        <Link
          href={`/producto/${product.slug}`}
          className="absolute inset-0 z-10"
          aria-label={`${product.name} de ${product.brand.name}`}
        />

        {product.images[0] ? (
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 24vw"
            className="object-contain p-4 sm:p-6"
            priority={priority}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
            <span className="font-display text-5xl text-ink/25">{product.name.charAt(0)}</span>
            <span className="micro text-ink/35">Imagen en preparación</span>
          </div>
        )}

        <div className="absolute left-3 top-3 z-20 flex flex-col items-start gap-1.5">
          {soldOut ? (
            <span className="bg-ink px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-surface">
              Agotado
            </span>
          ) : lowStock ? (
            <span className="bg-surface/90 px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-oxblood backdrop-blur">
              Últimas unidades
            </span>
          ) : null}
          {product.isNew && !soldOut ? (
            <span className="border border-ink/20 bg-surface/80 px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-ink backdrop-blur">
              Nuevo
            </span>
          ) : null}
        </div>

        {index !== undefined ? (
          <span className="absolute right-3 top-3 z-20 text-[10px] font-semibold tabular-nums text-ink/35">
            {String(index + 1).padStart(2, "0")}
          </span>
        ) : null}

        {canBuy ? (
          <button
            type="button"
            onClick={handleAdd}
            className={clsx(
              "absolute bottom-3 right-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full transition-all duration-300 lg:h-9 lg:w-9",
              added
                ? "bg-sage text-white"
                : "bg-surface/90 text-ink backdrop-blur hover:bg-ink hover:text-surface",
            )}
            aria-label={added ? "Añadido al carrito" : `Añadir ${product.name} al carrito`}
          >
            {added ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </button>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col pt-4 lg:pt-3">
        <div className="flex items-start justify-between gap-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
            {product.brand.name}
          </p>
          <span className="text-[9px] uppercase tracking-[0.14em] text-muted/80">
            {GENDER_LABELS[product.gender]}
          </span>
        </div>

        <h3 className="mt-1.5 font-display text-[1.02rem] leading-snug tracking-tight lg:mt-1 lg:text-[0.94rem]">
          <Link href={`/producto/${product.slug}`} className="transition-opacity hover:opacity-70">
            {product.name}
          </Link>
        </h3>

        <p className="mt-1 line-clamp-1 text-[11px] text-muted">{productMeta(product) || "Perfumería"}</p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <p className={clsx("text-sm font-semibold", soldOut ? "text-muted" : "text-ink")}>
            {formatPrice(offer.priceCents)}
          </p>
          <Link
            href={`/producto/${product.slug}`}
            className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted transition-colors hover:text-ink"
          >
            Ver
            <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
          </Link>
        </div>
      </div>
    </article>
  );
}
