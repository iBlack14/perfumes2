"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import type { PublicProduct } from "@atelier/shared";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import clsx from "clsx";

export function ProductPurchase({ product }: { product: PublicProduct }) {
  const router = useRouter();
  const { add } = useCart();
  const [variantId, setVariantId] = useState<string | null>(
    product.variants.find((variant) => variant.stock > 0)?.id ?? product.variants[0]?.id ?? null,
  );
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const selected = useMemo(
    () => product.variants.find((variant) => variant.id === variantId) ?? null,
    [product.variants, variantId],
  );

  const price = selected ? selected.priceCents : product.priceCents;
  const stock = selected ? selected.stock : product.stock;
  const available = stock > 0 && price !== null;
  const maxQuantity = Math.min(10, Math.max(1, stock));

  const addToCart = (thenCheckout = false) => {
    if (!available || price === null) return;
    add({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand.name,
      image: product.images[0] ?? "",
      priceCents: price,
      variantId: selected?.id ?? null,
      variantName: selected?.name ?? null,
      maxStock: stock,
      quantity,
    });
    if (thenCheckout) {
      router.push("/checkout");
      return;
    }
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div>
      <div className="flex items-baseline gap-3">
        <p className="font-display text-3xl tracking-tight lg:text-2xl">{formatPrice(price)}</p>
        {available ? (
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-sage">
            <span className="h-1.5 w-1.5 rounded-full bg-sage" />
            {stock <= 3 ? `Últimas ${stock}` : "Disponible"}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-oxblood">
            <span className="h-1.5 w-1.5 rounded-full bg-oxblood" />
            {stock <= 0 ? "Agotado" : "A consultar"}
          </span>
        )}
      </div>

      {product.variants.length > 0 ? (
        <fieldset className="mt-7 lg:mt-4">
          <legend className="field-label">Presentación</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {product.variants.map((variant) => {
              const disabled = variant.stock <= 0;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => {
                    setVariantId(variant.id);
                    setQuantity(1);
                  }}
                  disabled={disabled}
                  className={clsx(
                    "border px-4 py-2.5 text-left text-[11px] transition-colors lg:px-3 lg:py-2",
                    variant.id === variantId
                      ? "border-ink bg-ink text-surface"
                      : "border-line hover:border-ink/40",
                    disabled && "cursor-not-allowed opacity-40",
                  )}
                  aria-pressed={variant.id === variantId}
                >
                  <span className="block font-semibold uppercase tracking-[0.1em]">{variant.name}</span>
                  <span className="mt-0.5 block text-[10px] opacity-70">
                    {disabled ? "Agotado" : formatPrice(variant.priceCents)}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {available ? (
        <div className="mt-7 grid grid-cols-[7rem_minmax(0,1fr)] gap-2 lg:mt-4 xl:grid-cols-[7rem_minmax(0,1fr)_9rem]">
          <div className="inline-flex h-12 items-center justify-between border border-line px-2 lg:h-11">
            <button
              type="button"
              onClick={() => setQuantity((value) => Math.max(1, value - 1))}
              className="inline-flex h-8 w-8 items-center justify-center text-ink/70 hover:text-ink disabled:opacity-30"
              aria-label="Reducir cantidad"
              disabled={quantity <= 1}
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="text-sm font-semibold tabular-nums" aria-live="polite">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))}
              className="inline-flex h-8 w-8 items-center justify-center text-ink/70 hover:text-ink disabled:opacity-30"
              aria-label="Aumentar cantidad"
              disabled={quantity >= maxQuantity}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button type="button" onClick={() => addToCart(false)} className="btn btn-ink h-12 min-w-0 px-3 lg:h-11 lg:text-[10px]">
            {added ? (
              <>
                <Check className="h-4 w-4" /> Añadido
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" strokeWidth={1.6} /> Añadir al carrito
              </>
            )}
          </button>

          <button type="button" onClick={() => addToCart(true)} className="btn btn-ghost col-span-2 h-12 lg:h-11 xl:col-span-1">
            Comprar ahora
          </button>
        </div>
      ) : (
        <div className="mt-7 space-y-3 lg:mt-4">
          <Link href={`/contacto?producto=${encodeURIComponent(product.slug)}`} className="btn btn-ink w-full">
            Consultar disponibilidad
          </Link>
          <p className="text-[11px] leading-relaxed text-muted">
            {stock <= 0
              ? "Esta fragancia está agotada. Escríbenos y te avisamos cuando vuelva."
              : "El precio de esta presentación se confirma por asesoría."}
          </p>
        </div>
      )}

      <ul className="mt-8 space-y-2 border-t border-line pt-5 text-[11px] text-muted lg:mt-4 lg:space-y-1 lg:pt-3 lg:text-[10px]">
        <li>Asesoría personal antes y después de tu compra.</li>
        <li>Coordinamos pago y entrega por el canal que prefieras.</li>
        <li>Producto original, sellado y con stock verificado.</li>
      </ul>
    </div>
  );
}
