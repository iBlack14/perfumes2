"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Search, Trash2, X } from "lucide-react";
import type { PublicProduct, SectionDataMap, SectionType } from "@atelier/shared";
import { apiClient } from "@/lib/client";
import { ImageField } from "@/components/image-field";

type Cta = { label: string; href: string };

export function defaultSectionData(type: SectionType): SectionDataMap[SectionType] {
  switch (type) {
    case "hero":
      return {
        eyebrow: "Perfumería de autor",
        title: "Perfumería con",
        titleAccent: "criterio.",
        subtitle:
          "Fragancias árabes y de diseñador seleccionadas una a una. Encuentra una firma que hable de ti.",
        image: "",
        productSlug: "",
        primaryCta: { label: "Explorar catálogo", href: "/catalogo" },
        secondaryCta: { label: "Pedir asesoría", href: "/contacto" },
        note: "Curaduría · Carácter · Estela",
      };
    case "marquee":
      return { items: ["Perfumería árabe", "Diseñador", "Decants", "Asesoría personal"] };
    case "categories":
      return {
        eyebrow: "Explora",
        title: "Elige por carácter.",
        description: "Agrupamos el catálogo para que encuentres más rápido lo que va contigo.",
      };
    case "featured":
      return {
        eyebrow: "Selección",
        title: "Fragancias destacadas.",
        description: "Una muestra del archivo. Elige las que quieras mostrar o deja que la curaduría decida.",
        productIds: [],
        limit: 8,
      };
    case "editorial":
      return {
        eyebrow: "El criterio",
        title: "No vendemos perfumes. Ayudamos a elegir uno.",
        paragraphs: [
          "Cada fragancia entra al catálogo después de probarla, compararla y entender a quién le queda bien.",
        ],
        image: "",
        quote: "Un perfume no se elige con los ojos. Se elige con la memoria.",
        signature: "La casa",
      };
    case "bento":
      return {
        eyebrow: "La experiencia",
        title: "Comprar aquí se siente distinto.",
        items: [
          { title: "Asesoría real", text: "Conversamos contigo antes de recomendarte algo.", icon: "sparkles", tone: "dark" },
          { title: "Producto original", text: "Frascos sellados y verificados.", icon: "shield", tone: "light" },
          { title: "Decants", text: "Prueba antes de comprar el frasco completo.", icon: "leaf", tone: "light" },
        ],
      };
    case "testimonials":
      return { eyebrow: "Voces", title: "Lo que dicen quienes ya eligieron." };
    case "cta":
      return {
        eyebrow: "Asesoría",
        title: "¿No sabes cuál elegir?",
        text: "Cuéntanos qué te gusta y te proponemos opciones concretas.",
        buttonLabel: "Hablar con nosotros",
      };
    case "faq":
      return {
        eyebrow: "Dudas",
        title: "Antes de comprar.",
        items: [
          { question: "¿Los productos son originales?", answer: "Sí. Trabajamos con frascos sellados y verificados." },
        ],
      };
    case "richText":
      return {
        title: "Nuestra historia",
        blocks: [{ type: "p", text: "Escribe aquí el contenido de la página." }],
      };
  }
}

const ICONS = ["sparkles", "leaf", "shield", "truck", "compass", "gem"] as const;
const TONES = ["light", "dark", "accent"] as const;

const inputClass = "admin-input";

function Field({ label, children, help }: { label: string; children: React.ReactNode; help?: string }) {
  return (
    <div>
      <span className="admin-label">{label}</span>
      {children}
      {help ? <p className="field-help">{help}</p> : null}
    </div>
  );
}

function CtaFields({ value, onChange }: { value: Cta; onChange: (value: Cta) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <input className={inputClass} placeholder="Texto del botón" value={value.label} onChange={(event) => onChange({ ...value, label: event.target.value })} />
      <input className={inputClass} placeholder="/catalogo" value={value.href} onChange={(event) => onChange({ ...value, href: event.target.value })} />
    </div>
  );
}

function ProductPicker({
  ids,
  onChange,
  max = 12,
}: {
  ids: string[];
  onChange: (ids: string[]) => void;
  max?: number;
}) {
  const [selected, setSelected] = useState<PublicProduct[]>([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PublicProduct[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ids.length === 0) {
      setSelected([]);
      return;
    }
    let cancelled = false;
    fetch(`/api/products?ids=${encodeURIComponent(ids.join(","))}&limit=${ids.length}`)
      .then((response) => (response.ok ? response.json() : { items: [] }))
      .then((data: { items?: PublicProduct[] }) => {
        if (cancelled) return;
        const byId = new Map((data.items ?? []).map((product) => [product.id, product]));
        setSelected(ids.map((id) => byId.get(id)).filter((product): product is PublicProduct => Boolean(product)));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [ids]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    const timer = window.setTimeout(() => {
      setLoading(true);
      fetch(`/api/products?q=${encodeURIComponent(query.trim())}&limit=8`)
        .then((response) => (response.ok ? response.json() : { items: [] }))
        .then((data: { items?: PublicProduct[] }) => setResults(data.items ?? []))
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  return (
    <div className="space-y-3">
      {selected.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {selected.map((product) => (
            <li key={product.id} className="inline-flex items-center gap-2 border border-line bg-surface px-2 py-1 text-[11px]">
              <span className="max-w-[16rem] truncate">{product.name}</span>
              <button type="button" onClick={() => onChange(ids.filter((id) => id !== product.id))} aria-label="Quitar" className="text-muted hover:text-oxblood">
                <X className="h-3 w-3" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[11.5px] text-muted">Sin selección: se usará la curaduría automática.</p>
      )}

      {ids.length < max ? (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={1.5} />
          <input
            className={`${inputClass} pl-10`}
            placeholder="Buscar producto para añadir…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query.trim().length >= 2 ? (
            <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-64 overflow-y-auto border border-line bg-panel shadow-lg">
              {loading ? (
                <p className="flex items-center gap-2 px-3 py-2.5 text-[11.5px] text-muted"><Loader2 className="h-3 w-3 animate-spin" /> Buscando…</p>
              ) : results.length === 0 ? (
                <p className="px-3 py-2.5 text-[11.5px] text-muted">Sin resultados.</p>
              ) : (
                results.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[11.5px] hover:bg-black/[0.04]"
                    onClick={() => {
                      if (!ids.includes(product.id)) onChange([...ids, product.id]);
                      setQuery("");
                      setResults([]);
                    }}
                  >
                    <span className="truncate">{product.name}</span>
                    <span className="shrink-0 text-[9px] uppercase tracking-[0.1em] text-muted">{product.brand.name}</span>
                  </button>
                ))
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function SectionFields({
  type,
  data,
  onChange,
}: {
  type: SectionType;
  data: SectionDataMap[SectionType];
  onChange: (data: SectionDataMap[SectionType]) => void;
}) {
  if (type === "hero") {
    const d = data as SectionDataMap["hero"];
    const set = (patch: Partial<typeof d>) => onChange({ ...d, ...patch } as SectionDataMap["hero"]);
    return (
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Antetítulo"><input className={inputClass} value={d.eyebrow} onChange={(event) => set({ eyebrow: event.target.value })} /></Field>
          <Field label="Producto enlazado (slug)"><input className={inputClass} value={d.productSlug} onChange={(event) => set({ productSlug: event.target.value })} placeholder="slug-del-producto" /></Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Título *"><input className={inputClass} value={d.title} onChange={(event) => set({ title: event.target.value })} /></Field>
          <Field label="Título en cursiva"><input className={inputClass} value={d.titleAccent} onChange={(event) => set({ titleAccent: event.target.value })} /></Field>
        </div>
        <Field label="Subtítulo"><textarea className={inputClass} rows={3} value={d.subtitle} onChange={(event) => set({ subtitle: event.target.value })} /></Field>
        <ImageField label="Imagen principal" value={d.image} onChange={(image) => set({ image })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Botón principal"><CtaFields value={d.primaryCta} onChange={(primaryCta) => set({ primaryCta })} /></Field>
          <Field label="Botón secundario (opcional)"><CtaFields value={d.secondaryCta ?? { label: "", href: "" }} onChange={(secondaryCta) => set({ secondaryCta })} /></Field>
        </div>
        <Field label="Nota inferior"><input className={inputClass} value={d.note} onChange={(event) => set({ note: event.target.value })} /></Field>
      </div>
    );
  }

  if (type === "marquee") {
    const d = data as SectionDataMap["marquee"];
    return (
      <Field label="Frases del marquesina" help="Una por línea. Se repiten en bucle.">
        <textarea
          className={inputClass}
          rows={5}
          value={d.items.join("\n")}
          onChange={(event) => onChange({ items: event.target.value.split("\n").map((item) => item.trim()).filter(Boolean).slice(0, 20) } as SectionDataMap["marquee"])}
        />
      </Field>
    );
  }

  if (type === "categories" || type === "testimonials") {
    const d = data as SectionDataMap["categories"] | SectionDataMap["testimonials"];
    const hasDescription = type === "categories";
    return (
      <div className="space-y-4">
        <Field label="Antetítulo"><input className={inputClass} value={d.eyebrow} onChange={(event) => onChange({ ...d, eyebrow: event.target.value } as SectionDataMap[SectionType])} /></Field>
        <Field label="Título *"><input className={inputClass} value={d.title} onChange={(event) => onChange({ ...d, title: event.target.value } as SectionDataMap[SectionType])} /></Field>
        {hasDescription ? (
          <Field label="Descripción"><textarea className={inputClass} rows={3} value={(d as SectionDataMap["categories"]).description} onChange={(event) => onChange({ ...d, description: event.target.value } as SectionDataMap["categories"])} /></Field>
        ) : null}
      </div>
    );
  }

  if (type === "featured") {
    const d = data as SectionDataMap["featured"];
    const set = (patch: Partial<typeof d>) => onChange({ ...d, ...patch } as SectionDataMap["featured"]);
    return (
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Antetítulo"><input className={inputClass} value={d.eyebrow} onChange={(event) => set({ eyebrow: event.target.value })} /></Field>
          <Field label="Cantidad automática"><input className={inputClass} inputMode="numeric" value={String(d.limit)} onChange={(event) => set({ limit: Math.min(12, Math.max(2, Number(event.target.value) || 2)) })} /></Field>
        </div>
        <Field label="Título *"><input className={inputClass} value={d.title} onChange={(event) => set({ title: event.target.value })} /></Field>
        <Field label="Descripción"><textarea className={inputClass} rows={2} value={d.description} onChange={(event) => set({ description: event.target.value })} /></Field>
        <Field label="Productos seleccionados" help="Si eliges productos manualmente, se respeta ese orden.">
          <ProductPicker ids={d.productIds} onChange={(productIds) => set({ productIds })} />
        </Field>
      </div>
    );
  }

  if (type === "editorial") {
    const d = data as SectionDataMap["editorial"];
    const set = (patch: Partial<typeof d>) => onChange({ ...d, ...patch } as SectionDataMap["editorial"]);
    return (
      <div className="space-y-4">
        <Field label="Antetítulo"><input className={inputClass} value={d.eyebrow} onChange={(event) => set({ eyebrow: event.target.value })} /></Field>
        <Field label="Título *"><input className={inputClass} value={d.title} onChange={(event) => set({ title: event.target.value })} /></Field>
        <div className="space-y-2">
          <span className="admin-label">Párrafos</span>
          {d.paragraphs.map((paragraph, index) => (
            <div key={index} className="flex items-start gap-2">
              <textarea
                className={inputClass}
                rows={3}
                value={paragraph}
                onChange={(event) => set({ paragraphs: d.paragraphs.map((current, position) => (position === index ? event.target.value : current)) })}
              />
              {d.paragraphs.length > 1 ? (
                <button type="button" className="admin-btn admin-btn-xs" onClick={() => set({ paragraphs: d.paragraphs.filter((_, position) => position !== index) })} aria-label="Quitar párrafo">
                  <Trash2 className="h-3 w-3" />
                </button>
              ) : null}
            </div>
          ))}
          {d.paragraphs.length < 8 ? (
            <button type="button" className="admin-btn admin-btn-xs" onClick={() => set({ paragraphs: [...d.paragraphs, ""] })}>
              <Plus className="h-3 w-3" /> Añadir párrafo
            </button>
          ) : null}
        </div>
        <ImageField label="Imagen" value={d.image} onChange={(image) => set({ image })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Cita"><textarea className={inputClass} rows={2} value={d.quote} onChange={(event) => set({ quote: event.target.value })} /></Field>
          <Field label="Firma"><input className={inputClass} value={d.signature} onChange={(event) => set({ signature: event.target.value })} /></Field>
        </div>
      </div>
    );
  }

  if (type === "bento") {
    const d = data as SectionDataMap["bento"];
    const set = (patch: Partial<typeof d>) => onChange({ ...d, ...patch } as SectionDataMap["bento"]);
    return (
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Antetítulo"><input className={inputClass} value={d.eyebrow} onChange={(event) => set({ eyebrow: event.target.value })} /></Field>
          <Field label="Título *"><input className={inputClass} value={d.title} onChange={(event) => set({ title: event.target.value })} /></Field>
        </div>
        <div className="space-y-3">
          <span className="admin-label">Tarjetas ({d.items.length}/6)</span>
          {d.items.map((item, index) => (
            <div key={index} className="space-y-2 border border-line bg-surface p-3">
              <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]">
                <input className={inputClass} placeholder="Título" value={item.title} onChange={(event) => set({ items: d.items.map((current, position) => (position === index ? { ...current, title: event.target.value } : current)) })} />
                <select className={inputClass} value={item.icon} onChange={(event) => set({ items: d.items.map((current, position) => (position === index ? { ...current, icon: event.target.value as typeof item.icon } : current)) })}>
                  {ICONS.map((icon) => <option key={icon} value={icon}>{icon}</option>)}
                </select>
                <select className={inputClass} value={item.tone} onChange={(event) => set({ items: d.items.map((current, position) => (position === index ? { ...current, tone: event.target.value as typeof item.tone } : current)) })}>
                  {TONES.map((tone) => <option key={tone} value={tone}>{tone}</option>)}
                </select>
                <button type="button" className="admin-btn admin-btn-xs" onClick={() => set({ items: d.items.filter((_, position) => position !== index) })} disabled={d.items.length <= 1} aria-label="Quitar tarjeta">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
              <textarea className={inputClass} rows={2} placeholder="Descripción" value={item.text} onChange={(event) => set({ items: d.items.map((current, position) => (position === index ? { ...current, text: event.target.value } : current)) })} />
            </div>
          ))}
          {d.items.length < 6 ? (
            <button type="button" className="admin-btn admin-btn-xs" onClick={() => set({ items: [...d.items, { title: "", text: "", icon: "sparkles", tone: "light" }] })}>
              <Plus className="h-3 w-3" /> Añadir tarjeta
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  if (type === "cta") {
    const d = data as SectionDataMap["cta"];
    const set = (patch: Partial<typeof d>) => onChange({ ...d, ...patch } as SectionDataMap["cta"]);
    return (
      <div className="space-y-4">
        <Field label="Antetítulo"><input className={inputClass} value={d.eyebrow} onChange={(event) => set({ eyebrow: event.target.value })} /></Field>
        <Field label="Título *"><input className={inputClass} value={d.title} onChange={(event) => set({ title: event.target.value })} /></Field>
        <Field label="Texto"><textarea className={inputClass} rows={3} value={d.text} onChange={(event) => set({ text: event.target.value })} /></Field>
        <Field label="Texto del botón"><input className={inputClass} value={d.buttonLabel} onChange={(event) => set({ buttonLabel: event.target.value })} /></Field>
      </div>
    );
  }

  if (type === "faq") {
    const d = data as SectionDataMap["faq"];
    const set = (patch: Partial<typeof d>) => onChange({ ...d, ...patch } as SectionDataMap["faq"]);
    return (
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Antetítulo"><input className={inputClass} value={d.eyebrow} onChange={(event) => set({ eyebrow: event.target.value })} /></Field>
          <Field label="Título *"><input className={inputClass} value={d.title} onChange={(event) => set({ title: event.target.value })} /></Field>
        </div>
        <div className="space-y-3">
          <span className="admin-label">Preguntas ({d.items.length}/12)</span>
          {d.items.map((item, index) => (
            <div key={index} className="space-y-2 border border-line bg-surface p-3">
              <div className="flex items-center gap-2">
                <input className={inputClass} placeholder="Pregunta" value={item.question} onChange={(event) => set({ items: d.items.map((current, position) => (position === index ? { ...current, question: event.target.value } : current)) })} />
                <button type="button" className="admin-btn admin-btn-xs" onClick={() => set({ items: d.items.filter((_, position) => position !== index) })} disabled={d.items.length <= 1} aria-label="Quitar pregunta">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
              <textarea className={inputClass} rows={2} placeholder="Respuesta" value={item.answer} onChange={(event) => set({ items: d.items.map((current, position) => (position === index ? { ...current, answer: event.target.value } : current)) })} />
            </div>
          ))}
          {d.items.length < 12 ? (
            <button type="button" className="admin-btn admin-btn-xs" onClick={() => set({ items: [...d.items, { question: "", answer: "" }] })}>
              <Plus className="h-3 w-3" /> Añadir pregunta
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  const d = data as SectionDataMap["richText"];
  const set = (patch: Partial<typeof d>) => onChange({ ...d, ...patch } as SectionDataMap["richText"]);
  return (
    <div className="space-y-4">
      <Field label="Título *"><input className={inputClass} value={d.title} onChange={(event) => set({ title: event.target.value })} /></Field>
      <div className="space-y-3">
        <span className="admin-label">Bloques</span>
        {d.blocks.map((block, index) => (
          <div key={index} className="space-y-2 border border-line bg-surface p-3">
            <div className="flex items-center gap-2">
              <select
                className="admin-input w-36"
                value={block.type}
                onChange={(event) =>
                  set({
                    blocks: d.blocks.map((current, position) =>
                      position === index
                        ? event.target.value === "image"
                          ? { type: "image", src: "", alt: "" }
                          : { type: event.target.value as "p" | "h2" | "quote", text: "text" in current ? current.text : "" }
                        : current,
                    ),
                  })
                }
              >
                <option value="p">Párrafo</option>
                <option value="h2">Subtítulo</option>
                <option value="quote">Cita</option>
                <option value="image">Imagen</option>
              </select>
              <div className="ml-auto flex gap-1.5">
                <button type="button" className="admin-btn admin-btn-xs" disabled={index === 0} onClick={() => {
                  const blocks = [...d.blocks];
                  [blocks[index - 1], blocks[index]] = [blocks[index], blocks[index - 1]];
                  set({ blocks });
                }}>↑</button>
                <button type="button" className="admin-btn admin-btn-xs" disabled={index === d.blocks.length - 1} onClick={() => {
                  const blocks = [...d.blocks];
                  [blocks[index + 1], blocks[index]] = [blocks[index], blocks[index + 1]];
                  set({ blocks });
                }}>↓</button>
                <button type="button" className="admin-btn admin-btn-xs" disabled={d.blocks.length <= 1} onClick={() => set({ blocks: d.blocks.filter((_, position) => position !== index) })} aria-label="Quitar bloque">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>

            {"text" in block ? (
              <textarea
                className={inputClass}
                rows={block.type === "quote" ? 2 : 3}
                value={block.text}
                onChange={(event) => set({ blocks: d.blocks.map((current, position) => (position === index ? { ...current, text: event.target.value } : current)) })}
              />
            ) : (
              <div className="space-y-2">
                <ImageField label="Imagen" value={block.src} onChange={(src) => set({ blocks: d.blocks.map((current, position) => (position === index && current.type === "image" ? { ...current, src } : current)) })} />
                <input className={inputClass} placeholder="Texto alternativo" value={block.alt} onChange={(event) => set({ blocks: d.blocks.map((current, position) => (position === index && current.type === "image" ? { ...current, alt: event.target.value } : current)) })} />
              </div>
            )}
          </div>
        ))}
        {d.blocks.length < 40 ? (
          <button type="button" className="admin-btn admin-btn-xs" onClick={() => set({ blocks: [...d.blocks, { type: "p", text: "" }] })}>
            <Plus className="h-3 w-3" /> Añadir bloque
          </button>
        ) : null}
      </div>
    </div>
  );
}
