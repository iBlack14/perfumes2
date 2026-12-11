"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Loader2, Minus, Plus, Trash2 } from "lucide-react";
import type { SiteSettings } from "@atelier/shared";
import { useCart } from "@/lib/cart";
import { formatPrice, whatsappLink } from "@/lib/format";

type OrderResult = {
  id: string;
  code: string;
  totalCents: number;
  status: string;
};

export function CartView({ settings }: { settings: SiteSettings }) {
  const { items, hydrated, subtotal, setQuantity, remove, clear, count } = useCart();
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [order, setOrder] = useState<OrderResult | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending" || items.length === 0) return;
    setState("sending");
    setError("");

    const form = new FormData(event.currentTarget);
    const payload = {
      customerName: String(form.get("customerName") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      note: String(form.get("note") ?? "").trim(),
      _gotcha: String(form.get("_gotcha") ?? ""),
      items: items.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
      })),
    };

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await response.json().catch(() => ({}))) as OrderResult & { message?: string };
      if (!response.ok) throw new Error(body.message || "No pudimos crear el pedido");
      setOrder(body);
      setState("done");
      clear();
    } catch (submitError) {
      setError((submitError as Error).message);
      setState("error");
    }
  }

  if (!hydrated) {
    return (
      <div className="shell py-16">
        <div className="h-8 w-48 animate-pulse bg-surface-deep" />
        <div className="mt-8 h-40 animate-pulse bg-surface-deep/60" />
      </div>
    );
  }

  if (state === "done" && order) {
    const lines = items
      .map((item) => `• ${item.quantity} × ${item.name}${item.variantName ? ` (${item.variantName})` : ""}`)
      .join("\n");
    const message = `Hola, acabo de hacer el pedido ${order.code} en la web.\n${lines}\nTotal: ${formatPrice(
      order.totalCents,
    )}`;

    return (
      <div className="shell max-w-3xl py-14 md:py-20">
        <div className="border border-line bg-surface-deep/20 p-7 md:p-10">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-sage text-white">
            <Check className="h-5 w-5" strokeWidth={1.8} />
          </span>
          <p className="eyebrow mt-6">Pedido registrado</p>
          <h1 className="display-md mt-3">Gracias. Ya tenemos tu selección.</h1>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft">
            Tu pedido <strong className="font-semibold">{order.code}</strong> quedó registrado por un total de{" "}
            <strong className="font-semibold">{formatPrice(order.totalCents)}</strong>. Coordinaremos pago y
            entrega por el teléfono que indicaste.
          </p>

          {settings.contact.whatsapp ? (
            <a
              href={whatsappLink(settings.contact.whatsapp, message)}
              target="_blank"
              rel="noreferrer noopener"
              className="btn btn-ink mt-7"
            >
              Confirmar por WhatsApp
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
            </a>
          ) : null}

          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/catalogo" className="btn btn-ghost">
              Seguir explorando
            </Link>
            <button type="button" onClick={() => setState("idle")} className="btn btn-ghost">
              Ver carrito
            </button>
          </div>

          <p className="mt-6 border-t border-line pt-4 text-[11px] text-muted">
            Guarda tu código de pedido. Si necesitas cambiarlo, escríbenos y lo ajustamos antes de la entrega.
          </p>
        </div>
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
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
          {count} {count === 1 ? "producto" : "productos"}
        </p>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          <ul className="border-t border-line">
            {items.map((item) => (
              <li key={item.key} className="flex gap-4 border-b border-line py-5">
                <Link
                  href={`/producto/${item.slug}`}
                  className="relative h-24 w-20 shrink-0 overflow-hidden border border-line bg-surface-deep sm:h-28 sm:w-24"
                >
                  {item.image ? (
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="96px"
                      className="object-contain p-2 mix-blend-multiply"
                    />
                  ) : null}
                </Link>

                <div className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div>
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
                      className="inline-flex h-8 w-8 items-center justify-center text-muted hover:text-oxblood"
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
                      <span className="w-7 text-center text-xs font-semibold tabular-nums">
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

          <div className="mt-5 flex items-center justify-between">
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

        <aside className="lg:col-span-5 lg:col-start-8">
          <div className="border border-line bg-surface-deep/25 p-6">
            <h2 className="micro text-muted">Resumen</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-semibold">{formatPrice(subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Entrega</dt>
                <dd className="text-right text-[11px] uppercase tracking-[0.12em] text-muted">
                  A coordinar
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-line pt-3">
                <dt className="font-display text-lg">Total</dt>
                <dd className="font-display text-lg">{formatPrice(subtotal)}</dd>
              </div>
            </dl>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="customerName" className="field-label">
                  Nombre y apellido *
                </label>
                <input
                  id="customerName"
                  name="customerName"
                  required
                  minLength={2}
                  maxLength={120}
                  className="field"
                  autoComplete="name"
                />
              </div>
              <div>
                <label htmlFor="phone" className="field-label">
                  WhatsApp o teléfono *
                </label>
                <input
                  id="phone"
                  name="phone"
                  required
                  minLength={6}
                  maxLength={30}
                  className="field"
                  autoComplete="tel"
                  inputMode="tel"
                />
              </div>
              <div>
                <label htmlFor="email" className="field-label">
                  Correo (opcional)
                </label>
                <input id="email" name="email" type="email" maxLength={120} className="field" autoComplete="email" />
              </div>
              <div>
                <label htmlFor="note" className="field-label">
                  Nota para la entrega (opcional)
                </label>
                <textarea id="note" name="note" rows={2} maxLength={600} className="field resize-none" />
              </div>

              <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

              <label className="flex items-start gap-2.5 text-[11px] leading-relaxed text-muted">
                <input type="checkbox" required className="mt-0.5 h-3.5 w-3.5 accent-[var(--ink)]" />
                Acepto que me contacten para confirmar disponibilidad, pago y entrega.
              </label>

              {error ? (
                <p role="alert" className="border border-oxblood/30 bg-oxblood/5 p-3 text-xs text-oxblood">
                  {error}
                </p>
              ) : null}

              <button type="submit" className="btn btn-ink w-full" disabled={state === "sending"}>
                {state === "sending" ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Registrando pedido…
                  </>
                ) : (
                  "Confirmar pedido"
                )}
              </button>

              <p className="text-[10px] leading-relaxed text-muted">
                No se realiza ningún cobro en línea. El pedido queda registrado y coordinamos el pago contigo.
              </p>
            </form>
          </div>

          {settings.contact.whatsapp ? (
            <p className="mt-4 text-center text-[10px] uppercase tracking-[0.14em] text-muted">
              ¿Prefieres hablar primero?{" "}
              <a
                href={whatsappLink(settings.contact.whatsapp, "Hola, tengo una consulta sobre mi pedido.")}
                target="_blank"
                rel="noreferrer noopener"
                className="underline hover:text-ink"
              >
                Escríbenos
              </a>
            </p>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
