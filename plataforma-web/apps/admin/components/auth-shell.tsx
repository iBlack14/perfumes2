import type { ReactNode } from "react";
import Link from "next/link";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-surface lg:flex">
        <div
          className="pointer-events-none absolute -right-32 top-1/4 h-[28rem] w-[28rem] rounded-full opacity-30 blur-3xl"
          style={{ background: "radial-gradient(circle, #a98a5b, transparent 65%)" }}
          aria-hidden
        />
        <div className="relative">
          <p className="font-display text-[1.05rem] uppercase tracking-[0.3em]">Fragnifique</p>
          <p className="mt-1 text-[8px] uppercase tracking-[0.4em] text-white/40">Panel administrativo</p>
        </div>

        <div className="relative max-w-md">
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brass">Archivo olfativo</p>
          <p className="mt-4 font-display text-[2.6rem] leading-[1.05] tracking-tight">
            Tu catálogo, tu contenido y tus pedidos en un solo lugar.
          </p>
          <p className="mt-5 text-[13px] leading-relaxed text-surface/55">
            Publica cambios sin reconstruir el sitio. Cada edición queda registrada y puedes preparar
            borradores antes de hacerlos visibles.
          </p>
        </div>

        <div className="relative flex items-center justify-between text-[9px] uppercase tracking-[0.18em] text-white/30">
          <span>Acceso restringido</span>
          <span>{new Date().getFullYear()}</span>
        </div>
      </aside>

      <main className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="lg:hidden">
            <Link href="/" className="font-display text-lg uppercase tracking-[0.24em]">
              Fragnifique
            </Link>
            <p className="mt-1 text-[8px] uppercase tracking-[0.32em] text-muted">Panel administrativo</p>
          </div>

          <div className="mt-10 lg:mt-0">
            <h1 className="font-display text-[2rem] leading-tight tracking-tight">{title}</h1>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{subtitle}</p>
          </div>

          <div className="mt-8">{children}</div>

          {footer ? <div className="mt-8 text-center">{footer}</div> : null}
        </div>
      </main>
    </div>
  );
}
