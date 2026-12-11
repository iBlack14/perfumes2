"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { apiClient, errorMessage } from "@/lib/client";
import { ConfirmButton, EmptyState, Modal, Notice, PageHeader, Panel } from "@/components/ui";
import { ImageField } from "@/components/image-field";

type Placement = "home" | "catalog" | "product";

type Banner = {
  id: string;
  placement: Placement;
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
  ctaLabel: string;
  ctaHref: string;
  sortOrder: number;
  active: boolean;
};

type Draft = {
  id?: string;
  placement: Placement;
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
  ctaLabel: string;
  ctaHref: string;
  sortOrder: string;
  active: boolean;
};

const EMPTY: Draft = {
  placement: "home",
  eyebrow: "",
  title: "",
  subtitle: "",
  image: "",
  ctaLabel: "",
  ctaHref: "",
  sortOrder: "0",
  active: true,
};

const PLACEMENT_LABELS: Record<Placement, string> = {
  home: "Portada",
  catalog: "Catálogo",
  product: "Ficha de producto",
};

export function BannersManager({ initialItems }: { initialItems: Banner[] }) {
  const [items, setItems] = useState(initialItems);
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
    const data = await apiClient<{ banners: Banner[] }>("/api/admin/content/banners");
    setItems(data.banners);
  }

  async function save() {
    if (!editing || saving) return;
    if (!editing.title.trim()) return setError("El título es obligatorio");

    setSaving(true);
    setError("");
    const body = {
      placement: editing.placement,
      eyebrow: editing.eyebrow.trim(),
      title: editing.title.trim(),
      subtitle: editing.subtitle.trim(),
      image: editing.image.trim(),
      ctaLabel: editing.ctaLabel.trim(),
      ctaHref: editing.ctaHref.trim(),
      sortOrder: Math.max(0, Number(editing.sortOrder) || 0),
      active: editing.active,
    };

    try {
      if (editing.id) {
        await apiClient(`/api/admin/content/banners/${editing.id}`, { method: "PUT", body });
        setNotice("Banner actualizado.");
      } else {
        await apiClient("/api/admin/content/banners", { method: "POST", body });
        setNotice("Banner creado.");
      }
      setEditing(null);
      await reload();
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: Banner) {
    setError("");
    try {
      await apiClient(`/api/admin/content/banners/${item.id}`, { method: "DELETE" });
      setNotice("Banner eliminado.");
      await reload();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Contenido"
        title="Banners"
        description="Franjas promocionales con imagen y llamado a la acción. Se insertan en la portada sin tocar el diseño."
        actions={
          <button type="button" className="admin-btn admin-btn-primary" onClick={() => setEditing({ ...EMPTY })}>
            <Plus className="h-3.5 w-3.5" /> Nuevo banner
          </button>
        }
      />

      {notice ? <Notice tone="success" onClose={() => setNotice("")}>{notice}</Notice> : null}
      {error && !editing ? <Notice tone="error" onClose={() => setError("")}>{error}</Notice> : null}

      <Panel>
        {items.length === 0 ? (
          <EmptyState
            title="Sin banners"
            text="Crea una franja promocional para anunciar una colección, un descuento o una novedad."
          />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((item) => (
              <li key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="relative h-16 w-24 shrink-0 overflow-hidden border border-line bg-surface">
                  {item.image ? (
                    <Image src={item.image} alt="" fill sizes="96px" className="object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-[13px] font-medium">{item.title}</p>
                    <span className="admin-badge border-line text-muted">{PLACEMENT_LABELS[item.placement]}</span>
                    {!item.active ? <span className="admin-badge border-line text-muted">Oculto</span> : null}
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    {item.eyebrow ? `${item.eyebrow} · ` : ""}
                    {item.subtitle || "Sin subtítulo"} · orden {item.sortOrder}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  {item.ctaHref ? (
                    <Link href={item.ctaHref} className="admin-btn admin-btn-xs" target="_blank" rel="noreferrer">
                      <ArrowUpRight className="h-3 w-3" /> Destino
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    className="admin-btn admin-btn-xs"
                    onClick={() =>
                      setEditing({
                        id: item.id,
                        placement: item.placement,
                        eyebrow: item.eyebrow,
                        title: item.title,
                        subtitle: item.subtitle,
                        image: item.image,
                        ctaLabel: item.ctaLabel,
                        ctaHref: item.ctaHref,
                        sortOrder: String(item.sortOrder),
                        active: item.active,
                      })
                    }
                  >
                    <Pencil className="h-3 w-3" /> Editar
                  </button>
                  <ConfirmButton onConfirm={() => remove(item)} message={`¿Eliminar el banner "${item.title}"?`}>
                    <Trash2 className="h-3 w-3" />
                  </ConfirmButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Modal
        open={Boolean(editing)}
        onClose={() => {
          setEditing(null);
          setError("");
        }}
        title={editing?.id ? "Editar banner" : "Nuevo banner"}
        description="La portada muestra los banners activos con placement «Portada»."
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

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="admin-label" htmlFor="banner-placement">Ubicación</label>
                <select
                  id="banner-placement"
                  className="admin-input"
                  value={editing.placement}
                  onChange={(event) => setEditing({ ...editing, placement: event.target.value as Placement })}
                >
                  {Object.entries(PLACEMENT_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <p className="field-help">Hoy la portada es el único punto de renderizado público.</p>
              </div>
              <div>
                <label className="admin-label" htmlFor="banner-order">Orden</label>
                <input
                  id="banner-order"
                  className="admin-input"
                  inputMode="numeric"
                  value={editing.sortOrder}
                  onChange={(event) => setEditing({ ...editing, sortOrder: event.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="admin-label" htmlFor="banner-eyebrow">Antetítulo</label>
              <input
                id="banner-eyebrow"
                className="admin-input"
                value={editing.eyebrow}
                onChange={(event) => setEditing({ ...editing, eyebrow: event.target.value })}
                maxLength={80}
              />
            </div>

            <div>
              <label className="admin-label" htmlFor="banner-title">Título *</label>
              <input
                id="banner-title"
                className="admin-input"
                value={editing.title}
                onChange={(event) => setEditing({ ...editing, title: event.target.value })}
                maxLength={180}
              />
            </div>

            <div>
              <label className="admin-label" htmlFor="banner-subtitle">Subtítulo</label>
              <textarea
                id="banner-subtitle"
                className="admin-input"
                rows={2}
                value={editing.subtitle}
                onChange={(event) => setEditing({ ...editing, subtitle: event.target.value })}
                maxLength={400}
              />
            </div>

            <ImageField
              label="Imagen"
              value={editing.image}
              onChange={(image) => setEditing({ ...editing, image })}
              aspect="aspect-[1.9/1]"
              help="Se recorta como banda horizontal. Usa una imagen de al menos 1600 px de ancho."
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="admin-label" htmlFor="banner-cta-label">Texto del botón</label>
                <input
                  id="banner-cta-label"
                  className="admin-input"
                  value={editing.ctaLabel}
                  onChange={(event) => setEditing({ ...editing, ctaLabel: event.target.value })}
                  maxLength={50}
                />
              </div>
              <div>
                <label className="admin-label" htmlFor="banner-cta-href">Enlace del botón</label>
                <input
                  id="banner-cta-href"
                  className="admin-input"
                  value={editing.ctaHref}
                  onChange={(event) => setEditing({ ...editing, ctaHref: event.target.value })}
                  placeholder="/catalogo"
                  maxLength={300}
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 border border-line bg-surface px-3 py-2 text-[12px]">
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(event) => setEditing({ ...editing, active: event.target.checked })}
                className="h-3.5 w-3.5 accent-[var(--ink)]"
              />
              Visible en el sitio
            </label>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
