"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Mail } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { apiClient, errorMessage } from "@/lib/client";

export default function ForgotPage() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");

    const form = new FormData(event.currentTarget);
    try {
      await apiClient("/api/auth/forgot-password", {
        method: "POST",
        body: { email: String(form.get("email") ?? "").trim() },
      });
      setSent(true);
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Recupera tu acceso."
      subtitle="Escribe el correo de tu cuenta y, si existe, enviaremos un enlace para restablecer la contraseña."
      footer={
        <Link href="/login" className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-muted hover:text-ink">
          <ArrowLeft className="h-3 w-3" /> Volver al ingreso
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-4 border border-line bg-panel p-5">
          <p className="font-display text-xl tracking-tight">Revisa tu correo.</p>
          <p className="text-[12.5px] leading-relaxed text-muted">
            Si el correo está registrado, recibirás un enlace válido por 30 minutos. Revisa también la
            carpeta de spam. Si el servidor de correo no está configurado, contacta al propietario para
            restablecerlo desde consola.
          </p>
          <Link href="/login" className="admin-btn admin-btn-primary">
            Volver al ingreso
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5">
          <div>
            <label htmlFor="email" className="admin-label">
              Correo electrónico
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                strokeWidth={1.5}
              />
              <input id="email" name="email" type="email" required className="admin-input pl-10" autoComplete="username" />
            </div>
          </div>

          {error ? (
            <p role="alert" className="border border-oxblood/30 bg-oxblood/5 p-3 text-[12px] text-oxblood">
              {error}
            </p>
          ) : null}

          <button type="submit" className="admin-btn admin-btn-primary w-full" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {loading ? "Enviando…" : "Enviar enlace"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
