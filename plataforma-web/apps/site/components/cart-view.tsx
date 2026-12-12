"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Minus, Plus, Trash2 } from "lucide-react";
import type { SiteSettings } from "@atelier/shared";
import { useCart } from "@/lib/cart";
import { formatPrice, whatsappLink } from "@/lib/format";

export function CartView({ settings }: { settings: SiteSettings }) {
  const { items, hydrated, subtotal, setQuantity, remove, clear, count } = useCart();

  if (!hydrated) {
    return (
      <div className="shell py-16" aria-label="Cargando carrito">
        <div className="h-8 w-48 animate-pulse bg-surface-deep" />
        <div className="mt-8 h-40 animate-pulse bg-surface-deep/60" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="shell py-16 md:py-24">
        <span className="eyebrow">Carrito</span>
        <h1 className="display-lg mt-5 max-w-[14ch]">Tu selección está vacía.</h1>
        <p className="lede mt-5">
          Explora el catálogo y añade las fragancias que quieras probar. Si dudas, pide asesoría antes de
          decidir.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/catalogo" className="btn btn-ink">
            Ver catálogo
          </Link>
          <Link href="/contacto" className="btn btn-ghost">
            Pedir asesoría
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="shell py-10 md:py-14">
      <div className="flex items-end justify-between gap-5 border-b border-line pb-6">
        <div>
          <span className="eyebrow">Carrito</span>
          <h1 className="display-lg mt-4">Tu selección.</h1>
        </div>
        <p className="border border-line px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
          {count} {count === 1 ? "producto" : "productos"}
        </p>
      </div>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)] lg:gap-12 xl:gap-16">
        <div>
          <ul className="border-t border-line">
            {items.map((item) => (
              <li key={item.key} className="flex gap-4 border-b border-line py-5 sm:gap-5 sm:py-6">
                <Link
                  href={`/producto/${item.slug}`}
                  className="relative h-28 w-24 shrink-0 overflow-hidden border border-line bg-surface-deep sm:h-32 sm:w-28"
                >
                  {item.image ? (
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="112px"
                      className="object-contain p-2 mix-blend-multiply"
                    />
                  ) : null}
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted">
                        {item.brand}
                      </p>
                      <Link
                        href={`/producto/${item.slug}`}
                        className="mt-1 block font-display text-[1.05rem] leading-snug tracking-tight hover:opacity-70"
                      >
                        {item.name}
                      </Link>
                      {item.variantName ? (
                        <p className="mt-0.5 text-[10.5px] uppercase tracking-[0.12em] text-muted">
                          {item.variantName}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(item.key)}
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center text-muted hover:text-oxblood"
                      aria-label={`Quitar ${item.name} del carrito`}
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </div>

                  <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-3">
                    <div className="inline-flex h-9 items-center justify-between border border-line px-1">
                      <button
                        type="button"
                        onClick={() => setQuantity(item.key, item.quantity - 1)}
                        className="inline-flex h-7 w-7 items-center justify-center text-muted hover:text-ink disabled:opacity-30"
                        aria-label="Reducir cantidad"
                        disabled={item.quantity <= 1}
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-7 text-center text-xs font-semibold tabular-nums" aria-live="polite">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity(item.key, item.quantity + 1)}
                        className="inline-flex h-7 w-7 items-center justify-center text-muted hover:text-ink disabled:opacity-30"
                        aria-label="Aumentar cantidad"
                        disabled={item.quantity >= item.maxStock}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{formatPrice(item.priceCents * item.quantity)}</p>
                      {item.quantity > 1 ? (
                        <p className="text-[10px] text-muted">{formatPrice(item.priceCents)} c/u</p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-5 flex items-center justify-between gap-4">
            <Link href="/catalogo" className="link-line text-[10px] font-semibold uppercase tracking-[0.16em]">
              Seguir comprando
            </Link>
            <button
              type="button"
              onClick={clear}
              className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted hover:text-oxblood"
            >
              Vaciar carrito
            </button>
          </div>
        </div>

        <aside className="border-t border-line pt-5 sm:pt-7 lg:sticky lg:top-24">
          <h2 className="micro text-muted">Resumen de compra</h2>
          <p className="mt-2 text-[11px] text-muted">
            {count} {count === 1 ? "producto" : "productos"} en tu selección
          </p>
          <dl className="mt-5 space-y-3 border-t border-line pt-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-semibold">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Envío</dt>
              <dd className="text-right text-xs text-muted">A coordinar</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-line pt-3">
              <dt className="font-display text-lg">Total de productos</dt>
              <dd className="font-display text-lg">{formatPrice(subtotal)}</dd>
            </div>
          </dl>

          <Link href="/checkout" className="btn btn-ink mt-6 w-full">
            Continuar al checkout
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
          </Link>
          <p className="mt-4 border-t border-line pt-4 text-[10px] leading-relaxed text-muted">
            Confirmaremos contigo el costo de envío y el método de pago antes de cerrar el pedido.
          </p>

          {settings.contact.whatsapp ? (
            <p className="mt-4 text-center text-[10px] text-muted">
              ¿Prefieres hablar primero?{" "}
              <a
                href={whatsappLink(settings.contact.whatsapp, "Hola, tengo una consulta sobre mi pedido.")}
                target="_blank"
                rel="noreferrer noopener"
                className="underline hover:text-ink"
              >
                Escríbenos por WhatsApp
              </a>
            </p>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
