"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";

export function ContactForm({
  productId,
  productName,
}: {
  productId?: string;
  productName?: string;
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState(
    productName ? `Hola, me interesa ${productName}. ¿Está disponible y cuál es el precio actual?` : "",
  );
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (state === "sending") return;
    setState("sending");
    setError("");

    const form = new FormData(event.currentTarget);
    const payload = {
      name: String(form.get("name") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      message: String(form.get("message") ?? "").trim(),
      _gotcha: String(form.get("_gotcha") ?? ""),
      ...(productId ? { productId } : {}),
    };

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await response.json().catch(() => ({}))) as { message?: string };
      if (!response.ok) throw new Error(body.message || "No pudimos enviar tu consulta");
      setState("sent");
    } catch (submitError) {
      setError((submitError as Error).message);
      setState("error");
    }
  }

  if (state === "sent") {
    return (
      <div className="border border-line bg-surface-deep/30 p-8">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-sage text-white">
          <Check className="h-5 w-5" strokeWidth={1.8} />
        </span>
        <h2 className="display-md mt-5">Consulta enviada.</h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          Gracias por escribirnos. Te responderemos por el canal que indicaste lo antes posible.
        </p>
        <button
          type="button"
          onClick={() => {
            setState("idle");
            setMessage("");
          }}
          className="btn btn-ghost mt-6"
        >
          Enviar otra consulta
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="field-label">
            Nombre *
          </label>
          <input id="name" name="name" required minLength={2} maxLength={120} className="field" autoComplete="name" />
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
      </div>

      <div>
        <label htmlFor="email" className="field-label">
          Correo (opcional)
        </label>
        <input id="email" name="email" type="email" maxLength={120} className="field" autoComplete="email" />
      </div>

      <div>
        <label htmlFor="message" className="field-label">
          ¿Qué estás buscando? *
        </label>
        <textarea
          id="message"
          name="message"
          required
          minLength={5}
          maxLength={2000}
          rows={5}
          className="field resize-none"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Cuéntanos qué fragancias usas, qué notas te gustan o qué ocasión quieres cubrir."
        />
      </div>

      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      {error ? (
        <p role="alert" className="border border-oxblood/30 bg-oxblood/5 p-3 text-xs text-oxblood">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-ink" disabled={state === "sending"}>
          {state === "sending" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Enviando…
            </>
          ) : (
            "Enviar consulta"
          )}
        </button>
        <p className="text-[10px] uppercase tracking-[0.14em] text-muted">
          Respuesta personal, sin bots.
        </p>
      </div>
    </form>
  );
}
