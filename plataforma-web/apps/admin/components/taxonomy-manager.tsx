"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { apiClient, errorMessage } from "@/lib/client";
import { ConfirmButton, EmptyState, Modal, Notice, PageHeader, Panel } from "@/components/ui";
import { ImageField } from "@/components/image-field";
import { slugPreview } from "@/lib/format";

export type TaxonomyItem = {
  id: string;
  name: string;
  slug: string;
  description: string;
  logo?: string;
  image?: string;
  featured?: boolean;
  sortOrder: number;
  active: boolean;
  productCount: number;
};

type Kind = "brand" | "category";
type Draft = {
  id?: string;
  name: string;
  slug: string;
  description: string;
  media: string;
  featured: boolean;
  sortOrder: string;
  active: boolean;
};

const EMPTY: Draft = {
  name: "",
  slug: "",
  description: "",
  media: "",
  featured: false,
  sortOrder: "0",
  active: true,
};

function toDraft(item: TaxonomyItem): Draft {
  return {
    id: item.id,
    name: item.name,
    slug: item.slug,
    description: item.description,
    media: (item.logo ?? item.image ?? "") || "",
    featured: item.featured ?? false,
    sortOrder: String(item.sortOrder),
    active: item.active,
  };
}

export function TaxonomyManager({
  kind,
  initialItems,
}: {
  kind: Kind;
  initialItems: TaxonomyItem[];
}) {
  const isBrand = kind === "brand";
  const base = `/api/admin/catalog/${isBrand ? "brands" : "categories"}`;
  const [items, setItems] = useState(initialItems);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await apiClient<TaxonomyItem[]>(base);
      setItems(data);
    } catch (loadError) {
      setError(errorMessage(loadError));
    }
  }, [base]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filtered = items.filter((item) => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return item.name.toLowerCase().includes(term) || item.slug.includes(term);
  });

  async function save() {
    if (!editing || saving) return;
    if (!editing.name.trim()) {
      setError("El nombre es obligatorio");
      return;
    }
    setSaving(true);
    setError("");

    const payload = isBrand
      ? {
          name: editing.name.trim(),
          slug: editing.slug.trim() || undefined,
          description: editing.description.trim(),
          logo: editing.media.trim(),
          featured: editing.featured,
          sortOrder: Number(editing.sortOrder) || 0,
          active: editing.active,
        }
      : {
          name: editing.name.trim(),
          slug: editing.slug.trim() || undefined,
          description: editing.description.trim(),
          image: editing.media.trim(),
          sortOrder: Number(editing.sortOrder) || 0,
          active: editing.active,
        };

    try {
      if (editing.id) {
        await apiClient(`${base}/${editing.id}`, { method: "PUT", body: payload });
        setNotice(`${isBrand ? "Marca" : "Categoría"} actualizada`);
      } else {
        await apiClient(base, { method: "POST", body: payload });
        setNotice(`${isBrand ? "Marca" : "Categoría"} creada`);
      }
      setEditing(null);
      await load();
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: TaxonomyItem) {
    setError("");
    try {
      await apiClient(`${base}/${item.id}`, { method: "DELETE" });
      setNotice("Eliminado correctamente");
      await load();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catálogo"
        title={isBrand ? "Marcas" : "Categorías"}
        description={
          isBrand
            ? "Casas de perfumería que agrupan tus productos. La visibilidad y el orden se reflejan en el sitio."
            : "Agrupaciones editoriales del catálogo, con imagen y descripción propias."
        }
        actions={
          <button type="button" className="admin-btn admin-btn-primary" onClick={() => setEditing({ ...EMPTY })}>
            <Plus className="h-3.5 w-3.5" /> {isBrand ? "Nueva marca" : "Nueva categoría"}
          </button>
        }
      />

      {notice ? <Notice tone="success" onClose={() => setNotice("")}>{notice}</Notice> : null}
      {error && !editing ? <Notice tone="error" onClose={() => setError("")}>{error}</Notice> : null}

      <Panel>
        <div className="flex items-center gap-2 border-b border-line p-4">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={1.5} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={isBrand ? "Buscar una marca" : "Buscar una categoría"}
              className="admin-input pl-10"
            />
          </div>
          <p className="ml-auto text-[11px] text-muted">{filtered.length} de {items.length}</p>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No hay resultados"
            text={items.length === 0 ? "Crea el primer registro para empezar a organizar el catálogo." : "Prueba con otro término de búsqueda."}
          />
        ) : (
          <div className="admin-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{isBrand ? "Marca" : "Categoría"}</th>
                  <th>Slug</th>
                  <th>Productos</th>
                  <th>Estado</th>
                  <th>Orden</th>
                  <th className="text-right">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        {(item.logo ?? item.image) ? (
                          <div className="relative h-9 w-9 shrink-0 overflow-hidden border border-line bg-surface">
                            <Image src={(item.logo ?? item.image) as string} alt="" fill sizes="36px" className="object-contain p-0.5" />
                          </div>
                        ) : null}
                        <div>
                          <p className="font-medium">{item.name}</p>
                          {item.featured ? <p className="text-[9px] uppercase tracking-[0.12em] text-brass">Destacada</p> : null}
                        </div>
                      </div>
                    </td>
                    <td className="text-[11.5px] text-muted">{item.slug}</td>
                    <td className="tabular-nums">{item.productCount}</td>
                    <td>
                      <span className={`admin-badge ${item.active ? "border-sage/40 bg-sage/10 text-sage" : "border-line text-muted"}`}>
                        {item.active ? "Activa" : "Inactiva"}
                      </span>
                    </td>
                    <td className="tabular-nums text-muted">{item.sortOrder}</td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5">
                        <button type="button" className="admin-btn admin-btn-xs" onClick={() => setEditing(toDraft(item))}>
                          <Pencil className="h-3 w-3" /> Editar
                        </button>
                        <ConfirmButton
                          onConfirm={() => remove(item)}
                          message={`¿Eliminar "${item.name}"? Solo es posible si no tiene productos.`}
                          disabled={item.productCount > 0}
                        >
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

      <Modal
        open={Boolean(editing)}
        onClose={() => {
          setEditing(null);
          setError("");
        }}
        title={editing?.id ? `Editar ${isBrand ? "marca" : "categoría"}` : `Nueva ${isBrand ? "marca" : "categoría"}`}
        footer={
          <>
            <button type="button" className="admin-btn" onClick={() => setEditing(null)}>
              Cancelar
            </button>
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
              <label className="admin-label" htmlFor="tax-name">Nombre *</label>
              <input
                id="tax-name"
                className="admin-input"
                value={editing.name}
                onChange={(event) => setEditing({ ...editing, name: event.target.value, slug: editing.id ? editing.slug : slugPreview(event.target.value) })}
                maxLength={100}
              />
            </div>

            <div>
              <label className="admin-label" htmlFor="tax-slug">Slug</label>
              <input
                id="tax-slug"
                className="admin-input"
                value={editing.slug}
                onChange={(event) => setEditing({ ...editing, slug: slugPreview(event.target.value) })}
              />
              <p className="field-help">Identificador en URLs. Debe ser único.</p>
            </div>

            <div>
              <label className="admin-label" htmlFor="tax-desc">Descripción</label>
              <textarea
                id="tax-desc"
                className="admin-input"
                rows={3}
                value={editing.description}
                onChange={(event) => setEditing({ ...editing, description: event.target.value })}
                maxLength={600}
              />
            </div>

            <ImageField
              label={isBrand ? "Logotipo" : "Imagen"}
              value={editing.media}
              onChange={(value) => setEditing({ ...editing, media: value })}
              help={isBrand ? "Opcional. Se usa en la ficha y en el directorio." : "Se muestra en la portada y en el catálogo."}
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="admin-label" htmlFor="tax-order">Orden</label>
                <input
                  id="tax-order"
                  className="admin-input"
                  inputMode="numeric"
                  value={editing.sortOrder}
                  onChange={(event) => setEditing({ ...editing, sortOrder: event.target.value })}
                />
              </div>
              <div className="flex flex-col justify-end gap-2 pb-1">
                <label className="flex items-center gap-2.5 text-[12px]">
                  <input
                    type="checkbox"
                    checked={editing.active}
                    onChange={(event) => setEditing({ ...editing, active: event.target.checked })}
                    className="h-3.5 w-3.5 accent-[var(--ink)]"
                  />
                  Activa en el sitio
                </label>
                {isBrand ? (
                  <label className="flex items-center gap-2.5 text-[12px]">
                    <input
                      type="checkbox"
                      checked={editing.featured}
                      onChange={(event) => setEditing({ ...editing, featured: event.target.checked })}
                      className="h-3.5 w-3.5 accent-[var(--ink)]"
                    />
                    Destacar marca
                  </label>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
