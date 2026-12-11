"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LayoutTemplate, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { apiClient, errorMessage } from "@/lib/client";
import { Badge, ConfirmButton, EmptyState, Modal, Notice, PageHeader, Panel } from "@/components/ui";
import { slugPreview } from "@/lib/format";

type PageRow = {
  id: string;
  title: string;
  slug: string;
  status: "published" | "draft";
  seoTitle: string;
  seoDescription: string;
};

type Draft = {
  id?: string;
  title: string;
  slug: string;
  status: "published" | "draft";
  seoTitle: string;
  seoDescription: string;
};

const EMPTY: Draft = { title: "", slug: "", status: "published", seoTitle: "", seoDescription: "" };

export function PageManager({ initialPages }: { initialPages: PageRow[] }) {
  const [pages, setPages] = useState(initialPages);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function reload() {
    const data = await apiClient<{ pages: PageRow[] }>("/api/admin/content/pages");
    setPages(data.pages);
  }

  async function save() {
    if (!editing || saving) return;
    if (!editing.title.trim()) {
      setError("El título es obligatorio");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const body = {
        title: editing.title.trim(),
        slug: editing.slug.trim() || undefined,
        status: editing.status,
        seoTitle: editing.seoTitle.trim(),
        seoDescription: editing.seoDescription.trim(),
      };
      if (editing.id) {
        await apiClient(`/api/admin/content/pages/${editing.id}`, { method: "PUT", body });
        setNotice("Página actualizada.");
      } else {
        await apiClient("/api/admin/content/pages", { method: "POST", body });
        setNotice("Página creada. Añade sus secciones desde Contenido.");
      }
      setEditing(null);
      await reload();
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function remove(page: PageRow) {
    setError("");
    try {
      await apiClient(`/api/admin/content/pages/${page.id}`, { method: "DELETE" });
      setNotice("Página eliminada.");
      await reload();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Contenido"
        title="Páginas"
        description="Crea páginas editoriales (nosotros, guías, políticas) y edítalas con los mismos bloques de la portada."
        actions={
          <button type="button" className="admin-btn admin-btn-primary" onClick={() => setEditing({ ...EMPTY })}>
            <Plus className="h-3.5 w-3.5" /> Nueva página
          </button>
        }
      />

      {notice ? <Notice tone="success" onClose={() => setNotice("")}>{notice}</Notice> : null}
      {error && !editing ? <Notice tone="error" onClose={() => setError("")}>{error}</Notice> : null}

      <Panel>
        {pages.length === 0 ? (
          <EmptyState title="Aún no hay páginas" text="Crea la primera página editorial para tu sitio." />
        ) : (
          <div className="admin-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Página</th>
                  <th>Ruta</th>
                  <th>Estado</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {pages.map((page) => (
                  <tr key={page.id}>
                    <td>
                      <p className="font-medium">{page.title}</p>
                      {page.seoTitle ? <p className="text-[10.5px] text-muted">{page.seoTitle}</p> : null}
                    </td>
                    <td className="text-[11.5px] text-muted">/{page.slug}</td>
                    <td>
                      <Badge status={page.status} />
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <Link href={`/contenido?page=${encodeURIComponent(page.slug)}`} className="admin-btn admin-btn-xs">
                          <LayoutTemplate className="h-3 w-3" /> Secciones
                        </Link>
                        <button type="button" className="admin-btn admin-btn-xs" onClick={() => setEditing({ ...page })}>
                          <Pencil className="h-3 w-3" /> Editar
                        </button>
                        <ConfirmButton onConfirm={() => remove(page)} message={`¿Eliminar la página "${page.title}" y todas sus secciones?`}>
                          <Trash2 className="h-3 w-3" />
                        </ConfirmButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <p className="text-[11px] text-muted">
        La portada se edita directamente en <Link href="/contenido" className="underline">Contenido</Link>. Las páginas
        publicadas con secciones se sirven en <code>/&lt;slug&gt;</code>. Evita los slugs de rutas reservadas.
      </p>

      <Modal
        open={Boolean(editing)}
        onClose={() => {
          setEditing(null);
          setError("");
        }}
        title={editing?.id ? "Editar página" : "Nueva página"}
        footer={
          <>
            <button type="button" className="admin-btn" onClick={() => setEditing(null)}>Cancelar</button>
            <button type="button" className="admin-btn admin-btn-primary" onClick={() => void save()} disabled={saving}>
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {saving ? "Guardando…" : "Guardar"}
            </button>
          </>
        }
      >
        {editing ? (
          <div className="space-y-4">
            {error ? <Notice tone="error">{error}</Notice> : null}
            <div>
              <label className="admin-label" htmlFor="page-title">Título *</label>
              <input
                id="page-title"
                className="admin-input"
                value={editing.title}
                onChange={(event) => setEditing({ ...editing, title: event.target.value, slug: editing.id ? editing.slug : slugPreview(event.target.value) })}
              />
            </div>
            <div>
              <label className="admin-label" htmlFor="page-slug">Slug</label>
              <input id="page-slug" className="admin-input" value={editing.slug} onChange={(event) => setEditing({ ...editing, slug: slugPreview(event.target.value) })} />
              <p className="field-help">Reservado: home, catalogo, producto, marcas, contacto, carrito.</p>
            </div>
            <div>
              <label className="admin-label" htmlFor="page-status">Estado</label>
              <select id="page-status" className="admin-input" value={editing.status} onChange={(event) => setEditing({ ...editing, status: event.target.value as Draft["status"] })}>
                <option value="published">Publicada</option>
                <option value="draft">Borrador</option>
              </select>
            </div>
            <div>
              <label className="admin-label" htmlFor="page-seo-title">Título SEO</label>
              <input id="page-seo-title" className="admin-input" value={editing.seoTitle} onChange={(event) => setEditing({ ...editing, seoTitle: event.target.value })} />
            </div>
            <div>
              <label className="admin-label" htmlFor="page-seo-desc">Descripción SEO</label>
              <textarea id="page-seo-desc" className="admin-input" rows={3} value={editing.seoDescription} onChange={(event) => setEditing({ ...editing, seoDescription: event.target.value })} />
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
