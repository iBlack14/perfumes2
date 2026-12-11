"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Loader2, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { apiClient, errorMessage } from "@/lib/client";
import { ConfirmButton, EmptyState, Modal, Notice, PageHeader, Panel } from "@/components/ui";
import { ImageField } from "@/components/image-field";

type Testimonial = {
  id: string;
  name: string;
  location: string;
  quote: string;
  rating: number;
  image: string;
  sortOrder: number;
  active: boolean;
};

type Draft = {
  id?: string;
  name: string;
  location: string;
  quote: string;
  rating: string;
  image: string;
  sortOrder: string;
  active: boolean;
};

const EMPTY: Draft = {
  name: "",
  location: "",
  quote: "",
  rating: "5",
  image: "",
  sortOrder: "0",
  active: true,
};

function toDraft(item: Testimonial): Draft {
  return {
    id: item.id,
    name: item.name,
    location: item.location,
    quote: item.quote,
    rating: String(item.rating),
    image: item.image,
    sortOrder: String(item.sortOrder),
    active: item.active,
  };
}

export function TestimonialsManager({ initialItems }: { initialItems: Testimonial[] }) {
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
    const data = await apiClient<{ testimonials: Testimonial[] }>("/api/admin/content/testimonials");
    setItems(data.testimonials);
  }

  async function save() {
    if (!editing || saving) return;
    if (!editing.name.trim()) return setError("El nombre es obligatorio");
    if (!editing.quote.trim()) return setError("La cita es obligatoria");

    setSaving(true);
    setError("");
    const body = {
      name: editing.name.trim(),
      location: editing.location.trim(),
      quote: editing.quote.trim(),
      rating: Math.min(5, Math.max(1, Number(editing.rating) || 5)),
      image: editing.image.trim(),
      sortOrder: Math.max(0, Number(editing.sortOrder) || 0),
      active: editing.active,
    };

    try {
      if (editing.id) {
        await apiClient(`/api/admin/content/testimonials/${editing.id}`, { method: "PUT", body });
        setNotice("Testimonio actualizado.");
      } else {
        await apiClient("/api/admin/content/testimonials", { method: "POST", body });
        setNotice("Testimonio creado.");
      }
      setEditing(null);
      await reload();
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function remove(item: Testimonial) {
    setError("");
    try {
      await apiClient(`/api/admin/content/testimonials/${item.id}`, { method: "DELETE" });
      setNotice("Testimonio eliminado.");
      await reload();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Contenido"
        title="Testimonios"
        description="Voces reales de clientes. Se muestran en la sección de testimonios de la portada cuando está activa."
        actions={
          <button type="button" className="admin-btn admin-btn-primary" onClick={() => setEditing({ ...EMPTY })}>
            <Plus className="h-3.5 w-3.5" /> Nuevo testimonio
          </button>
        }
      />

      {notice ? <Notice tone="success" onClose={() => setNotice("")}>{notice}</Notice> : null}
      {error && !editing ? <Notice tone="error" onClose={() => setError("")}>{error}</Notice> : null}

      <Panel>
        {items.length === 0 ? (
          <EmptyState
            title="Aún no hay testimonios"
            text="Añade el primero para darle voz a tu comunidad. La sección permanece oculta si no hay testimonios activos."
          />
        ) : (
          <ul className="divide-y divide-line">
            {items.map((item) => (
              <li key={item.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-line bg-surface">
                  {item.image ? (
                    <Image src={item.image} alt="" fill sizes="48px" className="object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center font-display text-lg text-muted">
                      {item.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[13px] font-medium">{item.name}</p>
                    {item.location ? <span className="text-[10.5px] text-muted">{item.location}</span> : null}
                    <span className="inline-flex items-center gap-0.5 text-brass" aria-label={`${item.rating} de 5`}>
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star
                          key={index}
                          className="h-3 w-3"
                          fill={index < item.rating ? "currentColor" : "none"}
                          strokeWidth={1.4}
                        />
                      ))}
                    </span>
                    {!item.active ? (
                      <span className="admin-badge border-line text-muted">Oculto</span>
                    ) : null}
                  </div>
                  <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-muted">“{item.quote}”</p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <button type="button" className="admin-btn admin-btn-xs" onClick={() => setEditing(toDraft(item))}>
                    <Pencil className="h-3 w-3" /> Editar
                  </button>
                  <ConfirmButton onConfirm={() => remove(item)} message={`¿Eliminar el testimonio de ${item.name}?`}>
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
        title={editing?.id ? "Editar testimonio" : "Nuevo testimonio"}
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
                <label className="admin-label" htmlFor="testimonial-name">Nombre *</label>
                <input
                  id="testimonial-name"
                  className="admin-input"
                  value={editing.name}
                  onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                  maxLength={80}
                />
              </div>
              <div>
                <label className="admin-label" htmlFor="testimonial-location">Ciudad o referencia</label>
                <input
                  id="testimonial-location"
                  className="admin-input"
                  value={editing.location}
                  onChange={(event) => setEditing({ ...editing, location: event.target.value })}
                  maxLength={80}
                />
              </div>
            </div>

            <div>
              <label className="admin-label" htmlFor="testimonial-quote">Cita *</label>
              <textarea
                id="testimonial-quote"
                className="admin-input"
                rows={4}
                value={editing.quote}
                onChange={(event) => setEditing({ ...editing, quote: event.target.value })}
                maxLength={600}
              />
            </div>

            <ImageField
              label="Foto (opcional)"
              value={editing.image}
              onChange={(image) => setEditing({ ...editing, image })}
              help="Si no hay foto se muestra la inicial del nombre."
              aspect="aspect-square"
            />

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="admin-label" htmlFor="testimonial-rating">Valoración</label>
                <select
                  id="testimonial-rating"
                  className="admin-input"
                  value={editing.rating}
                  onChange={(event) => setEditing({ ...editing, rating: event.target.value })}
                >
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <option key={rating} value={rating}>{rating} de 5</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="admin-label" htmlFor="testimonial-order">Orden</label>
                <input
                  id="testimonial-order"
                  className="admin-input"
                  inputMode="numeric"
                  value={editing.sortOrder}
                  onChange={(event) => setEditing({ ...editing, sortOrder: event.target.value })}
                />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex items-center gap-2.5 text-[12px]">
                  <input
                    type="checkbox"
                    checked={editing.active}
                    onChange={(event) => setEditing({ ...editing, active: event.target.checked })}
                    className="h-3.5 w-3.5 accent-[var(--ink)]"
                  />
                  Visible en el sitio
                </label>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
