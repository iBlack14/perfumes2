import type { Metadata } from "next";
import Link from "next/link";
import { Eye, X } from "lucide-react";
import { getPreviewPayload } from "@/lib/api";
import { SectionList } from "@/components/section-renderer";

export const metadata: Metadata = {
  title: "Vista previa",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function PreviewPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const token = Array.isArray(params.token) ? params.token[0] : params.token;

  if (!token) {
    return (
      <div className="shell py-24">
        <h1 className="display-lg">Falta el enlace de vista previa.</h1>
        <p className="lede mt-4">Genera un enlace desde el panel administrativo para ver el borrador.</p>
        <Link href="/" className="btn btn-ink mt-8">
          Volver al inicio
        </Link>
      </div>
    );
  }

  let payload;
  try {
    payload = await getPreviewPayload(token);
  } catch {
    return (
      <div className="shell py-24">
        <h1 className="display-lg">Este enlace venció.</h1>
        <p className="lede mt-4">
          Los enlaces de vista previa duran 10 minutos. Genera uno nuevo desde el panel administrativo.
        </p>
        <Link href="/" className="btn btn-ink mt-8">
          Volver al inicio
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="sticky top-0 z-[65] flex items-center justify-between gap-4 bg-ink px-4 py-2.5 text-surface">
        <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em]">
          <Eye className="h-3.5 w-3.5 text-accent" strokeWidth={1.6} />
          Vista previa de borrador · no indexada
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-surface/70 hover:text-surface"
        >
          <X className="h-3.5 w-3.5" /> Salir
        </Link>
      </div>

      <SectionList
        sections={payload.sections}
        context={{
          categories: payload.categories,
          testimonials: payload.testimonials,
          featured: payload.featured,
          stats: payload.stats,
        }}
      />
    </>
  );
}
