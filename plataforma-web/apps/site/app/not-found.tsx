import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export default function NotFound() {
  return (
    <section className="shell flex min-h-[62vh] flex-col justify-center py-20">
      <span className="eyebrow">Error 404</span>
      <h1 className="display-xl mt-6 max-w-[12ch]">
        Esta página se <span className="italic-accent">evaporó.</span>
      </h1>
      <p className="lede mt-6">
        Puede que el enlace haya cambiado o que la fragancia ya no esté en el catálogo.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/catalogo" className="btn btn-ink">
          Ver catálogo
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
        </Link>
        <Link href="/" className="btn btn-ghost">
          Volver al inicio
        </Link>
      </div>
    </section>
  );
}
