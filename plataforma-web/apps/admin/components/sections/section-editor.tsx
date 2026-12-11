"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Rocket,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type { SectionDataMap, SectionType } from "@atelier/shared";
import { apiClient, errorMessage } from "@/lib/client";
import { Badge, ConfirmButton, Modal, Notice, PageHeader, Panel } from "@/components/ui";
import { SectionFields, defaultSectionData } from "@/components/sections/section-fields";

type AdminSection = {
  id: string;
  pageSlug: string;
  type: SectionType;
  sortOrder: number;
  visible: boolean;
  data: SectionDataMap[SectionType];
  draftData: SectionDataMap[SectionType] | null;
  hasDraft: boolean;
  updatedAt: string;
};

type PageOption = { slug: string; title: string; status: string };

const TYPE_LABELS: Record<SectionType, string> = {
  hero: "Portada / Hero",
  marquee: "Cinta de texto",
  categories: "Categorías",
  featured: "Productos destacados",
  editorial: "Editorial",
  bento: "Bento de beneficios",
  testimonials: "Testimonios",
  cta: "Llamado a la acción",
  faq: "Preguntas frecuentes",
  richText: "Texto enriquecido",
};

function titleOf(section: AdminSection): string {
  const data = section.draftData ?? section.data;
  if (data && typeof data === "object" && "title" in data && typeof (data as { title?: unknown }).title === "string") {
    return (data as { title: string }).title;
  }
  if (section.type === "marquee") return "Cinta en movimiento";
  return TYPE_LABELS[section.type];
}

export function SectionEditor({
  initialSections,
  pageSlug,
  pages,
}: {
  initialSections: AdminSection[];
  pageSlug: string;
  pages: PageOption[];
}) {
  const [sections, setSections] = useState(initialSections);
  const [editing, setEditing] = useState<{ id?: string; type: SectionType; data: SectionDataMap[SectionType]; visible: boolean } | null>(null);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState<"draft" | "publish" | null>(null);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    setSections(initialSections);
  }, [initialSections]);

  async function reload() {
    const data = await apiClient<{ sections: AdminSection[] }>(`/api/admin/content/sections?page=${encodeURIComponent(pageSlug)}`);
    setSections(data.sections);
  }

  async function save(publish: boolean) {
    if (!editing || saving) return;
    setSaving(publish ? "publish" : "draft");
    setError("");
    try {
      if (editing.id) {
        await apiClient(`/api/admin/content/sections/${editing.id}`, {
          method: "PUT",
          body: { data: editing.data, visible: editing.visible, publish },
        });
        setNotice(publish ? "Sección publicada." : "Borrador guardado. Publica cuando esté listo.");
      } else {
        await apiClient("/api/admin/content/sections", {
          method: "POST",
          body: {
            pageSlug,
            type: editing.type,
            sortOrder: sections.length,
            visible: editing.visible,
            data: editing.data,
          },
        });
        setNotice("Sección creada y publicada.");
      }
      setEditing(null);
      setAdding(false);
      await reload();
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(null);
    }
  }

  async function toggleVisible(section: AdminSection) {
    setBusyId(section.id);
    setError("");
    try {
      await apiClient(`/api/admin/content/sections/${section.id}`, {
        method: "PUT",
        body: { visible: !section.visible },
      });
      setSections((current) =>
        current.map((item) => (item.id === section.id ? { ...item, visible: !item.visible } : item)),
      );
    } catch (toggleError) {
      setError(errorMessage(toggleError));
    } finally {
      setBusyId("");
    }
  }

  async function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    [next[index], next[target]] = [next[target], next[index]];
    setSections(next.map((section, position) => ({ ...section, sortOrder: position })));
    setBusyId(sections[index].id);
    setError("");
    try {
      await apiClient("/api/admin/content/sections/reorder", {
        method: "POST",
        body: { pageSlug, order: next.map((section, position) => ({ id: section.id, sortOrder: position })) },
      });
    } catch (moveError) {
      setError(errorMessage(moveError));
      await reload();
    } finally {
      setBusyId("");
    }
  }

  async function publishDraft(section: AdminSection) {
    setBusyId(section.id);
    setError("");
    try {
      await apiClient(`/api/admin/content/sections/${section.id}/publish`, { method: "POST" });
      setNotice("Borrador publicado.");
      await reload();
    } catch (publishError) {
      setError(errorMessage(publishError));
    } finally {
      setBusyId("");
    }
  }

  async function discardDraft(section: AdminSection) {
    setBusyId(section.id);
    setError("");
    try {
      await apiClient(`/api/admin/content/sections/${section.id}/discard-draft`, { method: "POST" });
      setNotice("Borrador descartado.");
      await reload();
    } catch (discardError) {
      setError(errorMessage(discardError));
    } finally {
      setBusyId("");
    }
  }

  async function remove(section: AdminSection) {
    setBusyId(section.id);
    setError("");
    try {
      await apiClient(`/api/admin/content/sections/${section.id}`, { method: "DELETE" });
      setNotice("Sección eliminada.");
      await reload();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    } finally {
      setBusyId("");
    }
  }

  async function generatePreview() {
    setError("");
    try {
      const data = await apiClient<{ url: string; expiresIn: number }>("/api/admin/content/preview-link", { method: "POST" });
      setPreviewUrl(data.url);
      window.open(data.url, "_blank", "noopener");
    } catch (previewError) {
      setError(errorMessage(previewError));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Contenido"
        title="Secciones"
        description="Edita la estructura de la página: añade bloques, ocúltalos, reordénalos y publica sin reconstruir el sitio."
        actions={
          <>
            <button type="button" className="admin-btn" onClick={() => void generatePreview()}>
              <Eye className="h-3.5 w-3.5" /> Vista previa
            </button>
            <button type="button" className="admin-btn admin-btn-primary" onClick={() => setAdding(true)}>
              <Plus className="h-3.5 w-3.5" /> Añadir sección
            </button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-1.5">
        <Link
          href="/contenido"
          className={`admin-btn admin-btn-xs ${pageSlug === "home" ? "admin-btn-primary" : ""}`}
        >
          Portada
        </Link>
        {pages.map((page) => (
          <Link
            key={page.slug}
            href={`/contenido?page=${encodeURIComponent(page.slug)}`}
            className={`admin-btn admin-btn-xs ${pageSlug === page.slug ? "admin-btn-primary" : ""}`}
          >
            {page.title}
            {page.status !== "published" ? <span className="text-[8px] opacity-70">borrador</span> : null}
          </Link>
        ))}
      </div>

      {notice ? <Notice tone="success" onClose={() => setNotice("")}>{notice}</Notice> : null}
      {error ? <Notice tone="error" onClose={() => setError("")}>{error}</Notice> : null}

      {previewUrl ? (
        <p className="flex items-center gap-2 border border-line bg-panel px-3 py-2 text-[11px] text-muted">
          <ExternalLink className="h-3.5 w-3.5" />
          Enlace de vista previa válido 10 minutos:
          <a href={previewUrl} target="_blank" rel="noreferrer" className="truncate underline hover:text-ink">
            {previewUrl}
          </a>
        </p>
      ) : null}

      <Panel>
        {sections.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="font-display text-xl tracking-tight">Esta página aún no tiene secciones.</p>
            <p className="mt-2 text-[12.5px] text-muted">Añade la primera para empezar a construir la página.</p>
            <button type="button" className="admin-btn admin-btn-primary mt-5" onClick={() => setAdding(true)}>
              <Plus className="h-3.5 w-3.5" /> Añadir sección
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {sections.map((section, index) => (
              <li key={section.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="w-6 shrink-0 text-[11px] font-semibold tabular-nums text-muted">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-[13px] font-medium">{titleOf(section)}</p>
                      <span className="admin-badge border-line text-muted">{TYPE_LABELS[section.type]}</span>
                      {section.hasDraft ? <Badge status="draft">Borrador</Badge> : null}
                      {!section.visible ? <Badge status="archived">Oculta</Badge> : null}
                    </div>
                    <p className="mt-0.5 text-[10.5px] text-muted">
                      {section.hasDraft ? "Hay cambios sin publicar." : "Publicada en el sitio."}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
                  <button type="button" className="admin-btn admin-btn-xs" onClick={() => void move(index, -1)} disabled={index === 0 || busyId === section.id} aria-label="Subir">
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button type="button" className="admin-btn admin-btn-xs" onClick={() => void move(index, 1)} disabled={index === sections.length - 1 || busyId === section.id} aria-label="Bajar">
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button type="button" className="admin-btn admin-btn-xs" onClick={() => void toggleVisible(section)} disabled={busyId === section.id} title={section.visible ? "Ocultar" : "Mostrar"}>
                    {section.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-xs"
                    onClick={() => setEditing({ id: section.id, type: section.type, data: (section.draftData ?? section.data) as SectionDataMap[SectionType], visible: section.visible })}
                  >
                    <Pencil className="h-3 w-3" /> Editar
                  </button>
                  {section.hasDraft ? (
                    <>
                      <button type="button" className="admin-btn admin-btn-xs admin-btn-accent" onClick={() => void publishDraft(section)} disabled={busyId === section.id}>
                        <UploadCloud className="h-3 w-3" /> Publicar
                      </button>
                      <button type="button" className="admin-btn admin-btn-xs" onClick={() => void discardDraft(section)} disabled={busyId === section.id}>
                        Descartar
                      </button>
                    </>
                  ) : null}
                  <ConfirmButton onConfirm={() => remove(section)} message="¿Eliminar esta sección? Esta acción no se puede deshacer.">
                    <Trash2 className="h-3 w-3" />
                  </ConfirmButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        title="Añadir sección"
        description="Elige el tipo de bloque que quieres insertar al final de la página."
      >
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(TYPE_LABELS) as SectionType[]).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                setAdding(false);
                setEditing({ type, data: defaultSectionData(type), visible: true });
              }}
              className="border border-line bg-surface px-3 py-3 text-left text-[12px] transition-colors hover:border-ink"
            >
              {TYPE_LABELS[type]}
            </button>
          ))}
        </div>
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.id ? "Editar sección" : `Nueva sección · ${editing ? TYPE_LABELS[editing.type] : ""}`}
        description="Los cambios se guardan como borrador hasta que los publiques."
        wide
        footer={
          <>
            <button type="button" className="admin-btn" onClick={() => setEditing(null)}>
              Cancelar
            </button>
            {editing?.id ? (
              <button type="button" className="admin-btn" onClick={() => void save(false)} disabled={Boolean(saving)}>
                {saving === "draft" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Guardar borrador
              </button>
            ) : null}
            <button type="button" className="admin-btn admin-btn-primary" onClick={() => void save(true)} disabled={Boolean(saving)}>
              {saving === "publish" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />}
              {editing?.id ? "Publicar" : "Crear y publicar"}
            </button>
          </>
        }
      >
        {editing ? (
          <div className="space-y-4">
            {editing.id ? (
              <label className="flex items-center gap-2.5 border border-line bg-surface px-3 py-2 text-[12px]">
                <input
                  type="checkbox"
                  checked={editing.visible}
                  onChange={(event) => setEditing({ ...editing, visible: event.target.checked })}
                  className="h-3.5 w-3.5 accent-[var(--ink)]"
                />
                Visible en el sitio
              </label>
            ) : null}
            <SectionFields
              type={editing.type}
              data={editing.data}
              onChange={(data) => setEditing({ ...editing, data })}
            />
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
