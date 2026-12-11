"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import { AuthShell } from "@/components/auth-shell";
import { apiClient, errorMessage } from "@/lib/client";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");

    const form = new FormData(event.currentTarget);
    try {
      await apiClient<{ user: { id: string } }>("/api/auth/login", {
        method: "POST",
        body: {
          email: String(form.get("email") ?? "").trim(),
          password: String(form.get("password") ?? ""),
        },
      });
      router.replace(next && next.startsWith("/") ? next : "/");
      router.refresh();
    } catch (submitError) {
      setError(errorMessage(submitError));
      setLoading(false);
    }
  }

  return (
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
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="username"
            className="admin-input pl-10"
            placeholder="admin@fragnifique.local"
          />
        </div>
      </div>

      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="password" className="admin-label">
            Contraseña
          </label>
          <Link href="/forgot" className="mb-1 text-[10px] uppercase tracking-[0.1em] text-muted hover:text-ink">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>
        <div className="relative">
          <Lock
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            strokeWidth={1.5}
          />
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="admin-input pl-10"
            placeholder="••••••••••"
          />
        </div>
      </div>

      {error ? (
        <p role="alert" className="border border-oxblood/30 bg-oxblood/5 p-3 text-[12px] text-oxblood">
          {error}
        </p>
      ) : null}

      <button type="submit" className="admin-btn admin-btn-primary w-full" disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {loading ? "Ingresando…" : "Ingresar al panel"}
        {!loading ? <ArrowRight className="h-3.5 w-3.5" /> : null}
      </button>

      <p className="text-center text-[10px] leading-relaxed text-muted">
        Acceso exclusivo para el equipo. Las sesiones quedan registradas.
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <AuthShell
      title="Bienvenido de vuelta."
      subtitle="Ingresa con tu cuenta para gestionar el catálogo, el contenido y los pedidos."
    >
      <Suspense fallback={<div className="h-72 skeleton" />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
