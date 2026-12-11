"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Loader2, Lock } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { apiClient, errorMessage } from "@/lib/client";

function ResetForm() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError("");

    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    if (password !== confirm) {
      setError("Las contraseñas no coinciden");
      return;
    }
    if (password.length < 10) {
      setError("La contraseña debe tener al menos 10 caracteres");
      return;
    }

    setLoading(true);
    try {
      await apiClient("/api/auth/reset-password", { method: "POST", body: { token, password } });
      setDone(true);
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="space-y-4 border border-line bg-panel p-5">
        <p className="font-display text-xl tracking-tight">Enlace incompleto.</p>
        <p className="text-[12.5px] leading-relaxed text-muted">
          El enlace no incluye un token válido. Solicita uno nuevo desde la página de recuperación.
        </p>
        <Link href="/forgot" className="admin-btn admin-btn-primary">
          Solicitar enlace
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="space-y-4 border border-line bg-panel p-5">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-sage text-white">
          <Check className="h-5 w-5" />
        </span>
        <p className="font-display text-xl tracking-tight">Contraseña actualizada.</p>
        <p className="text-[12.5px] leading-relaxed text-muted">
          Ya puedes ingresar con tu nueva contraseña. Por seguridad, cerramos las sesiones anteriores.
        </p>
        <Link href="/login" className="admin-btn admin-btn-primary">
          Ir al ingreso
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <label htmlFor="password" className="admin-label">
          Nueva contraseña
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={1.5} />
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={10}
            className="admin-input pl-10"
            autoComplete="new-password"
          />
        </div>
        <p className="field-help">Mínimo 10 caracteres.</p>
      </div>

      <div>
        <label htmlFor="confirm" className="admin-label">
          Confirmar contraseña
        </label>
        <input
          id="confirm"
          name="confirm"
          type="password"
          required
          minLength={10}
          className="admin-input"
          autoComplete="new-password"
        />
      </div>

      {error ? (
        <p role="alert" className="border border-oxblood/30 bg-oxblood/5 p-3 text-[12px] text-oxblood">
          {error}
        </p>
      ) : null}

      <button type="submit" className="admin-btn admin-btn-primary w-full" disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {loading ? "Guardando…" : "Guardar contraseña"}
      </button>
    </form>
  );
}

export default function ResetPage() {
  return (
    <AuthShell
      title="Nueva contraseña."
      subtitle="Define una contraseña segura para recuperar el acceso al panel."
      footer={
        <Link href="/login" className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-muted hover:text-ink">
          <ArrowLeft className="h-3 w-3" /> Volver al ingreso
        </Link>
      }
    >
      <Suspense fallback={<div className="h-64 skeleton" />}>
        <ResetForm />
      </Suspense>
    </AuthShell>
  );
}
