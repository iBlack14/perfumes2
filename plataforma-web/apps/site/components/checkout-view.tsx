"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CreditCard, Loader2, MessageCircle, X } from "lucide-react";
import type { OrderInput, SiteSettings } from "@atelier/shared";
import { useCart, type CartItem } from "@/lib/cart";
import { formatPrice, whatsappLink } from "@/lib/format";

type OrderResult = {
  id: string;
  code: string;
  totalCents: number;
  status: string;
};

type PaymentProvider = "culqi" | "easypay" | "other";

const PAYMENT_PROVIDERS: { id: PaymentProvider; name: string; detail: string }[] = [
  { id: "culqi", name: "Culqi", detail: "Tarjeta de crédito o débito" },
  { id: "easypay", name: "EasyPay", detail: "Pasarela de pago" },
  { id: "other", name: "Otro proveedor", detail: "Escribe el nombre" },
];

export function CheckoutView({ settings }: { settings: SiteSettings }) {
  const { items, hydrated, subtotal, clear } = useCart();
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [order, setOrder] = useState<OrderResult | null>(null);
  const [submittedItems, setSubmittedItems] = useState<CartItem[]>([]);
  const [paymentProvider, setPaymentProvider] = useState<PaymentProvider | null>(null);
  const [customProviderName, setCustomProviderName] = useState("");
  const [submittedPaymentProviderName, setSubmittedPaymentProviderName] = useState("");
  const [pendingOrder, setPendingOrder] = useState<OrderInput | null>(null);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const paymentDialogRef = useRef<HTMLDialogElement>(null);
  const cardNumberRef = useRef<HTMLInputElement>(null);
  const cardholderRef = useRef<HTMLInputElement>(null);
  const expiryRef = useRef<HTMLInputElement>(null);
  const securityCodeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const dialog = paymentDialogRef.current;
    if (!dialog) return;
    if (paymentDialogOpen && !dialog.open) dialog.showModal();
    if (!paymentDialogOpen && dialog.open) dialog.close();
  }, [paymentDialogOpen]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending" || items.length === 0 || paymentDialogOpen) return;
    if (!paymentProvider) {
      setError("Selecciona un método de pago para continuar con la simulación.");
      return;
    }
    setError("");

    const form = new FormData(event.currentTarget);
    const submitted = items.map((item) => ({ ...item }));
    const payload: OrderInput = {
      customerName: String(form.get("customerName") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      note: String(form.get("note") ?? "").trim(),
      paymentProvider,
      paymentProviderName:
        paymentProvider === "other"
          ? customProviderName.trim()
          : PAYMENT_PROVIDERS.find((provider) => provider.id === paymentProvider)?.name ?? "Culqi",
      _gotcha: String(form.get("_gotcha") ?? ""),
      items: submitted.map((item) => ({
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
      })),
    };
    setSubmittedItems(submitted);
    setPendingOrder(payload);
    setPaymentDialogOpen(true);
  }

  async function submitSimulation() {
    if (!pendingOrder || state === "sending") return;
    const cardNumber = cardNumberRef.current?.value.replace(/\D/g, "") ?? "";
    const cardholder = cardholderRef.current?.value.trim() ?? "";
    const expiry = expiryRef.current?.value ?? "";
    const securityCode = securityCodeRef.current?.value ?? "";
    const [monthText, yearText] = expiry.split("/").map((part) => part.trim());
    const month = Number(monthText);
    if (cardNumber.length !== 16) {
      setPaymentError("Ingresa los 16 dígitos de la tarjeta.");
      return;
    }
    if (!cardholder || /[^\p{L}\s]/u.test(cardholder)) {
      setPaymentError("El nombre del titular solo debe contener letras y espacios.");
      return;
    }
    if (!/^\d{2}\/\d{2}$/.test(expiry) || month < 1 || month > 12 || !yearText) {
      setPaymentError("Ingresa un vencimiento válido en formato MM/AA.");
      return;
    }
    if (!/^\d{3,4}$/.test(securityCode)) {
      setPaymentError("Ingresa un código de seguridad de 3 o 4 dígitos.");
      return;
    }
    setPaymentError("");
    setState("sending");
    setError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pendingOrder),
      });
      const body = (await response.json().catch(() => ({}))) as OrderResult & { message?: string };
      if (!response.ok) throw new Error(body.message || "No pudimos crear el pedido");
      setSubmittedPaymentProviderName(pendingOrder.paymentProviderName);
      setOrder(body);
      setState("done");
      setPaymentDialogOpen(false);
      clear();
    } catch (submitError) {
      setError((submitError as Error).message);
      setState("error");
      setPaymentDialogOpen(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="shell py-16" aria-label="Cargando checkout">
        <div className="h-8 w-48 animate-pulse bg-surface-deep" />
        <div className="mt-8 h-80 animate-pulse bg-surface-deep/60" />
      </div>
    );
  }

  if (state === "done" && order) {
    const lines = submittedItems
      .map((item) => `• ${item.quantity} × ${item.name}${item.variantName ? ` (${item.variantName})` : ""}`)
      .join("\n");
    const message = `Hola, acabo de hacer el pedido ${order.code} en la web.\n${lines}\nTotal: ${formatPrice(
      order.totalCents,
    )}\nMétodo elegido: ${submittedPaymentProviderName} (simulación, sin cobro).`;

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
            <strong className="font-semibold">{formatPrice(order.totalCents)}</strong>. Elegiste{" "}
            <strong className="font-semibold">{submittedPaymentProviderName}</strong> en modo simulación; no se
            realizó ningún cobro. Coordinaremos la entrega contigo.
          </p>

          {settings.contact.whatsapp ? (
            <a
              href={whatsappLink(settings.contact.whatsapp, message)}
              target="_blank"
              rel="noreferrer noopener"
              className="btn btn-ink mt-7"
            >
              Enviar pedido por WhatsApp
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
            </a>
          ) : null}

          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/catalogo" className="btn btn-ghost">
              Seguir explorando
            </Link>
          </div>

          <p className="mt-6 border-t border-line pt-4 text-[11px] text-muted">
            Guarda tu código de pedido. Si necesitas hacer un cambio, escríbenos antes de coordinar la entrega.
          </p>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="shell py-16 md:py-24">
        <span className="eyebrow">Checkout</span>
        <h1 className="display-lg mt-5 max-w-[14ch]">Tu carrito está vacío.</h1>
        <p className="lede mt-5">Añade una fragancia al carrito para continuar con tu pedido.</p>
        <Link href="/catalogo" className="btn btn-ink mt-8">
          Ver catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="shell py-5 md:py-7">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-center justify-between gap-4">
          <Link href="/carrito" className="link-line text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            <ArrowLeft className="h-3.5 w-3.5" /> Volver al carrito
          </Link>
          <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted">Paso 2 de 3 · Tus datos</p>
        </div>

        <div className="mt-4 border-b border-line pb-4">
          <span className="eyebrow">Checkout</span>
          <h1 className="display-md mt-2">Completa tu pedido.</h1>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-ink-soft">
            Déjanos tus datos para confirmar disponibilidad y coordinar la entrega.
          </p>
        </div>

        <form onSubmit={onSubmit} className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.72fr)] lg:gap-8">
            <section aria-labelledby="contact-heading">
              <h2 id="contact-heading" className="font-display text-xl tracking-tight">
                Datos de contacto
              </h2>
              <p className="mt-1 text-[10px] text-muted">Los usaremos solo para atender este pedido.</p>

              <div className="mt-3 grid gap-x-5 gap-y-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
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
                  <input
                    id="email"
                    name="email"
                    type="email"
                    maxLength={120}
                    className="field"
                    autoComplete="email"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="note" className="field-label">
                    Nota para la entrega (opcional)
                  </label>
                  <textarea id="note" name="note" rows={2} maxLength={600} className="field resize-none" />
                </div>
              </div>

              <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

              <label className="mt-4 flex items-start gap-2.5 text-[10px] leading-relaxed text-muted">
                <input type="checkbox" required className="mt-0.5 h-3.5 w-3.5 accent-[var(--ink)]" />
                Acepto que me contacten para confirmar disponibilidad, pago y entrega.
              </label>
            </section>

          <aside className="border border-line bg-surface-deep/25 p-4 sm:p-5 lg:sticky lg:top-24">
            <h2 className="micro text-muted">Tu pedido</h2>
            <ul className="mt-2 max-h-24 divide-y divide-line overflow-y-auto border-y border-line">
              {items.map((item) => (
                <li key={item.key} className="flex items-center gap-3 py-3">
                  <div className="relative h-14 w-12 shrink-0 overflow-hidden border border-line bg-surface-deep">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt=""
                        fill
                        sizes="48px"
                        className="object-contain p-1 mix-blend-multiply"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{item.name}</p>
                    <p className="mt-1 text-[10px] text-muted">
                      {item.variantName ? `${item.variantName} · ` : ""}Cant. {item.quantity}
                    </p>
                  </div>
                  <p className="shrink-0 text-xs">{formatPrice(item.priceCents * item.quantity)}</p>
                </li>
              ))}
            </ul>

            <div className="mt-2 flex items-baseline justify-between gap-4 border-b border-line pb-2">
              <span className="text-[11px] text-muted">Productos</span>
              <span className="font-display text-base">{formatPrice(subtotal)}</span>
            </div>
            <p className="mt-1.5 text-[9px] text-muted">Envío a coordinar; te confirmaremos el total final.</p>

            <section className="mt-3 border-t border-line pt-3" aria-labelledby="payment-heading">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 id="payment-heading" className="text-sm font-semibold">Método de pago</h2>
                  <p className="mt-0.5 text-[10px] text-muted">Elige el proveedor para esta simulación.</p>
                </div>
                <span className="shrink-0 border border-accent/40 px-2 py-1 text-[8px] font-semibold uppercase tracking-[0.1em] text-muted">
                  Demo
                </span>
              </div>

              <fieldset className="mt-2 grid grid-cols-2 gap-1.5" aria-labelledby="payment-heading">
                <legend className="sr-only">Elige un proveedor de pago</legend>
                {PAYMENT_PROVIDERS.map((provider) => {
                  const selected = paymentProvider === provider.id;
                  return (
                    <label
                      key={provider.id}
                      className={`flex cursor-pointer items-center gap-2 border px-2 py-1.5 transition-colors ${
                        provider.id === "other" ? "col-span-2" : ""
                      } ${selected ? "border-ink bg-surface-deep/60" : "border-line hover:border-ink/40"}`}
                    >
                      <input
                        type="radio"
                        name="paymentProvider"
                        value={provider.id}
                        required
                        checked={selected}
                        onChange={() => {
                          setPaymentProvider(provider.id);
                          setError("");
                        }}
                        className="h-3.5 w-3.5 shrink-0 accent-[var(--ink)]"
                      />
                      <span className="min-w-0">
                        <span className="flex items-center gap-1 text-[11px] font-semibold">
                          {provider.id !== "other" ? <CreditCard className="h-3 w-3 text-muted" /> : null}
                          {provider.name}
                        </span>
                        <span className="block truncate text-[9px] text-muted">{provider.detail}</span>
                      </span>
                    </label>
                  );
                })}
              </fieldset>

              {paymentProvider === "other" ? (
                <div className="mt-2">
                  <label htmlFor="customPaymentProvider" className="field-label">Nombre del proveedor *</label>
                  <input
                    id="customPaymentProvider"
                    value={customProviderName}
                    onChange={(event) => setCustomProviderName(event.target.value)}
                    required
                    minLength={2}
                    maxLength={60}
                    autoComplete="off"
                    className="field py-2 text-sm"
                    placeholder="Escribe el nombre"
                  />
                </div>
              ) : null}

              <p className="mt-1.5 flex items-start gap-1.5 text-[9px] leading-relaxed text-muted">
                <MessageCircle className="mt-0.5 h-3 w-3 shrink-0" strokeWidth={1.5} />
                No se abrirá la pasarela ni se realizará ningún cobro.
              </p>
            </section>

            {error ? (
              <p role="alert" className="mt-3 border border-oxblood/30 bg-oxblood/5 p-2.5 text-[11px] text-oxblood">
                {error}
              </p>
            ) : null}

            <button type="submit" className="btn btn-ink mt-3 w-full" disabled={state === "sending"}>
              Continuar al pago
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.7} />
            </button>
          </aside>
        </form>

        <dialog
          ref={paymentDialogRef}
          aria-labelledby="simulated-payment-title"
          onCancel={(event) => {
            event.preventDefault();
            setPaymentDialogOpen(false);
          }}
          className="m-auto w-[calc(100%-2rem)] max-w-xl border border-line bg-surface p-0 text-ink shadow-2xl backdrop:bg-ink/60"
        >
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
            <div>
              <p className="eyebrow">Simulación de pago</p>
              <h2 id="simulated-payment-title" className="font-display mt-2 text-2xl tracking-tight">
                Paga con {pendingOrder?.paymentProviderName ?? "tu proveedor"}.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setPaymentDialogOpen(false)}
              className="inline-flex h-9 w-9 items-center justify-center text-muted hover:text-ink"
              aria-label="Cerrar ventana de pago"
              disabled={state === "sending"}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-5 px-5 py-5 sm:px-7 sm:py-6">
            <div className="grid gap-4">
              <div>
                <label htmlFor="demo-entry-a" className="field-label">
                  Número de tarjeta
                </label>
                <input
                  ref={cardNumberRef}
                  id="demo-entry-a"
                  name="demo-entry-a"
                  type="text"
                  inputMode="numeric"
                  autoComplete="new-password"
                  placeholder="0000 0000 0000 0000"
                  maxLength={19}
                  onChange={(event) => {
                    const digits = event.currentTarget.value.replace(/\D/g, "").slice(0, 16);
                    event.currentTarget.value = digits.replace(/(\d{4})(?=\d)/g, "$1 ");
                    setPaymentError("");
                  }}
                  className="field"
                />
              </div>
              <div>
                <label htmlFor="demo-entry-b" className="field-label">
                  Nombre del titular
                </label>
                <input
                  ref={cardholderRef}
                  id="demo-entry-b"
                  name="demo-entry-b"
                  type="text"
                  autoComplete="new-password"
                  placeholder="Nombre como aparece en la tarjeta"
                  maxLength={60}
                  onChange={(event) => {
                    event.currentTarget.value = event.currentTarget.value.replace(/[^\p{L}\s]/gu, "");
                    setPaymentError("");
                  }}
                  className="field"
                />
              </div>
              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label htmlFor="demo-entry-c" className="field-label">
                    Vencimiento
                  </label>
                  <input
                    ref={expiryRef}
                    id="demo-entry-c"
                    name="demo-entry-c"
                    type="text"
                    inputMode="numeric"
                    autoComplete="new-password"
                    placeholder="MM / AA"
                    maxLength={5}
                    onChange={(event) => {
                      let digits = event.currentTarget.value.replace(/\D/g, "").slice(0, 4);
                      if (digits.length >= 2) {
                        const month = Number(digits.slice(0, 2));
                        if (month < 1 || month > 12) digits = digits.slice(0, 1);
                      }
                      event.currentTarget.value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
                      setPaymentError("");
                    }}
                    className="field"
                  />
                </div>
                <div>
                  <label htmlFor="demo-entry-d" className="field-label">
                    Código de seguridad
                  </label>
                  <input
                    ref={securityCodeRef}
                    id="demo-entry-d"
                    name="demo-entry-d"
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    placeholder="CVV"
                    maxLength={4}
                    onChange={(event) => {
                      event.currentTarget.value = event.currentTarget.value.replace(/\D/g, "").slice(0, 4);
                      setPaymentError("");
                    }}
                    className="field"
                  />
                </div>
              </div>
            </div>

            {paymentError ? <p role="alert" className="text-xs text-oxblood">{paymentError}</p> : null}

            <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Total de productos</p>
                <p className="mt-1 font-display text-xl">{formatPrice(subtotal)}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentDialogOpen(false)}
                  className="btn btn-ghost px-3 sm:px-4"
                  disabled={state === "sending"}
                >
                  Volver
                </button>
                <button
                  type="button"
                  onClick={submitSimulation}
                  className="btn btn-ink px-3 sm:px-4"
                  disabled={state === "sending"}
                >
                  {state === "sending" ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Registrando…
                    </>
                  ) : (
                    "Pagar"
                  )}
                </button>
              </div>
            </div>
          </div>
        </dialog>

        {settings.contact.whatsapp ? (
          <p className="mt-8 text-center text-[10px] text-muted">
            ¿Necesitas ayuda?{" "}
            <a
              href={whatsappLink(settings.contact.whatsapp, "Hola, necesito ayuda con mi pedido.")}
              target="_blank"
              rel="noreferrer noopener"
              className="underline hover:text-ink"
            >
              Escríbenos por WhatsApp
            </a>
          </p>
        ) : null}
      </div>
    </div>
  );
}
