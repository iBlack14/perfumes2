"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Eye, Loader2, Plus, Rocket, Trash2 } from "lucide-react";
import type { SiteSettings } from "@atelier/shared";
import { apiClient, errorMessage } from "@/lib/client";
import { Notice, PageHeader, Panel } from "@/components/ui";
import { ImageField } from "@/components/image-field";

type TabKey = "brand" | "contact" | "social" | "seo" | "theme" | "navigation";

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "brand", label: "Marca" },
  { key: "contact", label: "Contacto" },
  { key: "social", label: "Redes" },
  { key: "seo", label: "SEO" },
  { key: "theme", label: "Tema" },
  { key: "navigation", label: "Navegación" },
];

export function SettingsForm({
  initialSettings,
  hasDraft,
}: {
  initialSettings: SiteSettings;
  hasDraft: boolean;
}) {
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [tab, setTab] = useState<TabKey>("brand");
  const [saving, setSaving] = useState<"draft" | "publish" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(hasDraft);
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  async function save(publish: boolean) {
    if (saving) return;
    setSaving(publish ? "publish" : "draft");
    setError("");
    try {
      await apiClient("/api/admin/content/settings", { method: "PUT", body: settings });
      if (publish) {
        await apiClient("/api/admin/content/settings/publish", { method: "POST" });
        setPending(false);
        setNotice("Configuración publicada. Ya se refleja en el sitio.");
      } else {
        setPending(true);
        setNotice("Borrador guardado. El sitio público no cambió.");
      }
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setSaving(null);
    }
  }

  async function discard() {
    if (!window.confirm("¿Descartar los cambios sin publicar?")) return;
    setError("");
    try {
      await apiClient("/api/admin/content/settings/discard-draft", { method: "POST" });
      setNotice("Borrador descartado.");
      setPending(false);
      window.location.reload();
    } catch (discardError) {
      setError(errorMessage(discardError));
    }
  }

  async function preview() {
    setError("");
    try {
      const data = await apiClient<{ url: string }>("/api/admin/content/preview-link", { method: "POST" });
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
        title="Configuración del sitio"
        description="Marca, contacto, redes, SEO y tema visual. Los cambios se preparan como borrador y se publican cuando tú decidas."
        actions={
          <>
            <button type="button" className="admin-btn" onClick={() => void preview()}>
              <Eye className="h-3.5 w-3.5" /> Ver borrador
            </button>
            <button type="button" className="admin-btn" onClick={() => void save(false)} disabled={Boolean(saving)}>
              {saving === "draft" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Guardar borrador
            </button>
            <button type="button" className="admin-btn admin-btn-primary" onClick={() => void save(true)} disabled={Boolean(saving)}>
              {saving === "publish" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />}
              Publicar
            </button>
          </>
        }
      />

      {notice ? <Notice tone="success" onClose={() => setNotice("")}>{notice}</Notice> : null}
      {error ? <Notice tone="error" onClose={() => setError("")}>{error}</Notice> : null}
      {pending ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-brass/40 bg-brass/10 px-3 py-2.5 text-[11.5px] text-[#7a5c2e]">
          <span>Hay cambios sin publicar. El sitio público sigue mostrando la versión anterior.</span>
          <button type="button" className="admin-btn admin-btn-xs" onClick={() => void discard()}>
            Descartar borrador
          </button>
        </div>
      ) : null}

      {previewUrl ? (
        <p className="border border-line bg-panel px-3 py-2 text-[11px] text-muted">
          Vista previa (10 min):{" "}
          <a href={previewUrl} target="_blank" rel="noreferrer" className="underline hover:text-ink">
            {previewUrl}
          </a>
        </p>
      ) : null}

      <div className="flex flex-wrap gap-1.5 border-b border-line pb-3">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`admin-btn admin-btn-xs ${tab === item.key ? "admin-btn-primary" : ""}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "brand" ? (
        <Panel title="Identidad de marca">
          <div className="grid gap-4 p-4 lg:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label className="admin-label" htmlFor="brand-name">Nombre</label>
                <input id="brand-name" className="admin-input" value={settings.brand.name} onChange={(event) => set("brand", { ...settings.brand, name: event.target.value })} />
              </div>
              <div>
                <label className="admin-label" htmlFor="brand-tagline">Tagline</label>
                <input id="brand-tagline" className="admin-input" value={settings.brand.tagline} onChange={(event) => set("brand", { ...settings.brand, tagline: event.target.value })} />
              </div>
              <div>
                <label className="admin-label" htmlFor="brand-desc">Descripción</label>
                <textarea id="brand-desc" className="admin-input" rows={3} value={settings.brand.description} onChange={(event) => set("brand", { ...settings.brand, description: event.target.value })} />
              </div>
              <div>
                <label className="admin-label" htmlFor="brand-announcement">Anuncio superior</label>
                <input id="brand-announcement" className="admin-input" value={settings.theme.announcement} onChange={(event) => set("theme", { ...settings.theme, announcement: event.target.value })} />
                <p className="field-help">Déjalo vacío para ocultar la barra de anuncio.</p>
              </div>
            </div>
            <div className="space-y-4">
              <ImageField label="Logotipo" value={settings.brand.logo} onChange={(logo) => set("brand", { ...settings.brand, logo })} help="Si está vacío, se usa el nombre en tipografía." />
              <ImageField label="Favicon" value={settings.brand.favicon} onChange={(favicon) => set("brand", { ...settings.brand, favicon })} />
            </div>
          </div>
        </Panel>
      ) : null}

      {tab === "contact" ? (
        <Panel title="Datos de contacto">
          <div className="space-y-4 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="admin-label" htmlFor="contact-wa">WhatsApp</label>
                <input id="contact-wa" className="admin-input" value={settings.contact.whatsapp} onChange={(event) => set("contact", { ...settings.contact, whatsapp: event.target.value })} placeholder="+51 9XX XXX XXX" />
                <p className="field-help">Si queda vacío, los botones de WhatsApp se ocultan.</p>
              </div>
              <div>
                <label className="admin-label" htmlFor="contact-phone">Teléfono</label>
                <input id="contact-phone" className="admin-input" value={settings.contact.phone} onChange={(event) => set("contact", { ...settings.contact, phone: event.target.value })} />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="admin-label" htmlFor="contact-email">Correo</label>
                <input id="contact-email" type="email" className="admin-input" value={settings.contact.email} onChange={(event) => set("contact", { ...settings.contact, email: event.target.value })} />
              </div>
              <div>
                <label className="admin-label" htmlFor="contact-map">Enlace de mapa</label>
                <input id="contact-map" className="admin-input" value={settings.contact.mapUrl} onChange={(event) => set("contact", { ...settings.contact, mapUrl: event.target.value })} />
              </div>
            </div>
            <div>
              <label className="admin-label" htmlFor="contact-address">Dirección</label>
              <input id="contact-address" className="admin-input" value={settings.contact.address} onChange={(event) => set("contact", { ...settings.contact, address: event.target.value })} />
            </div>

            <div>
              <span className="admin-label">Horario</span>
              <div className="space-y-2">
                {settings.contact.hours.map((hour, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <input
                      className="admin-input"
                      placeholder="Lunes a viernes"
                      value={hour.label}
                      onChange={(event) =>
                        set("contact", {
                          ...settings.contact,
                          hours: settings.contact.hours.map((current, position) => (position === index ? { ...current, label: event.target.value } : current)),
                        })
                      }
                    />
                    <input
                      className="admin-input"
                      placeholder="9:00 – 19:00"
                      value={hour.value}
                      onChange={(event) =>
                        set("contact", {
                          ...settings.contact,
                          hours: settings.contact.hours.map((current, position) => (position === index ? { ...current, value: event.target.value } : current)),
                        })
                      }
                    />
                    <button type="button" className="admin-btn admin-btn-xs" onClick={() => set("contact", { ...settings.contact, hours: settings.contact.hours.filter((_, position) => position !== index) })} aria-label="Quitar horario">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                {settings.contact.hours.length < 10 ? (
                  <button type="button" className="admin-btn admin-btn-xs" onClick={() => set("contact", { ...settings.contact, hours: [...settings.contact.hours, { label: "", value: "" }] })}>
                    <Plus className="h-3 w-3" /> Añadir horario
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </Panel>
      ) : null}

      {tab === "social" ? (
        <Panel title="Redes sociales">
          <div className="grid gap-4 p-4 sm:grid-cols-2">
            {(
              [
                ["instagram", "Instagram"],
                ["tiktok", "TikTok"],
                ["facebook", "Facebook"],
                ["pinterest", "Pinterest"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="admin-label" htmlFor={`social-${key}`}>{label}</label>
                <input
                  id={`social-${key}`}
                  className="admin-input"
                  value={settings.social[key]}
                  onChange={(event) => set("social", { ...settings.social, [key]: event.target.value })}
                  placeholder={`https://${key}.com/tu-cuenta`}
                />
              </div>
            ))}
          </div>
        </Panel>
      ) : null}

      {tab === "seo" ? (
        <Panel title="SEO y compartición">
          <div className="space-y-4 p-4">
            <div>
              <label className="admin-label" htmlFor="seo-template">Plantilla de título</label>
              <input id="seo-template" className="admin-input" value={settings.seo.titleTemplate} onChange={(event) => set("seo", { ...settings.seo, titleTemplate: event.target.value })} />
              <p className="field-help">Usa %s como marcador del título de cada página.</p>
            </div>
            <div>
              <label className="admin-label" htmlFor="seo-description">Meta descripción</label>
              <textarea id="seo-description" className="admin-input" rows={3} value={settings.seo.description} onChange={(event) => set("seo", { ...settings.seo, description: event.target.value })} />
            </div>
            <div>
              <label className="admin-label" htmlFor="seo-keywords">Palabras clave</label>
              <input
                id="seo-keywords"
                className="admin-input"
                value={settings.seo.keywords.join(", ")}
                onChange={(event) => set("seo", { ...settings.seo, keywords: event.target.value.split(",").map((keyword) => keyword.trim()).filter(Boolean).slice(0, 20) })}
              />
              <p className="field-help">Separadas por comas.</p>
            </div>
            <ImageField label="Imagen Open Graph" value={settings.seo.ogImage} onChange={(ogImage) => set("seo", { ...settings.seo, ogImage })} aspect="aspect-[1.9/1]" />
          </div>
        </Panel>
      ) : null}

      {tab === "theme" ? (
        <Panel title="Tema visual">
          <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="admin-label" htmlFor="theme-font">Tipografía de títulos</label>
              <select id="theme-font" className="admin-input" value={settings.theme.displayFont} onChange={(event) => set("theme", { ...settings.theme, displayFont: event.target.value as SiteSettings["theme"]["displayFont"] })}>
                <option value="fraunces">Fraunces</option>
                <option value="cormorant">Cormorant Garamond</option>
                <option value="manrope">Manrope</option>
              </select>
            </div>
            {(
              [
                ["accent", "Acento"],
                ["surface", "Fondo"],
                ["ink", "Tinta"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="admin-label" htmlFor={`theme-${key}`}>{label}</label>
                <div className="flex items-center gap-2">
                  <input
                    id={`theme-${key}`}
                    type="color"
                    className="h-10 w-12 border border-line bg-panel p-1"
                    value={settings.theme[key]}
                    onChange={(event) => set("theme", { ...settings.theme, [key]: event.target.value })}
                  />
                  <input
                    className="admin-input"
                    value={settings.theme[key]}
                    onChange={(event) => set("theme", { ...settings.theme, [key]: event.target.value })}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="border-t border-line px-4 py-3 text-[11px] text-muted">
            Los colores deben ser hexadecimales de 6 dígitos. El sitio los aplica mediante variables CSS sin recompilar.
          </p>
        </Panel>
      ) : null}

      {tab === "navigation" ? (
        <Panel title="Menú de navegación">
          <div className="space-y-2 p-4">
            {settings.navigation.map((item, index) => (
              <div key={index} className="grid gap-2 border border-line bg-surface p-2 sm:grid-cols-[1fr_1fr_auto]">
                <input className="admin-input" placeholder="Etiqueta" value={item.label} onChange={(event) => set("navigation", settings.navigation.map((current, position) => (position === index ? { ...current, label: event.target.value } : current)))} />
                <input className="admin-input" placeholder="/catalogo" value={item.href} onChange={(event) => set("navigation", settings.navigation.map((current, position) => (position === index ? { ...current, href: event.target.value } : current)))} />
                <div className="flex gap-1.5">
                  <button type="button" className="admin-btn admin-btn-xs" disabled={index === 0} onClick={() => {
                    const next = [...settings.navigation];
                    [next[index - 1], next[index]] = [next[index], next[index - 1]];
                    set("navigation", next);
                  }} aria-label="Subir"><ArrowUp className="h-3 w-3" /></button>
                  <button type="button" className="admin-btn admin-btn-xs" disabled={index === settings.navigation.length - 1} onClick={() => {
                    const next = [...settings.navigation];
                    [next[index + 1], next[index]] = [next[index], next[index + 1]];
                    set("navigation", next);
                  }} aria-label="Bajar"><ArrowDown className="h-3 w-3" /></button>
                  <button type="button" className="admin-btn admin-btn-xs" onClick={() => set("navigation", settings.navigation.filter((_, position) => position !== index))} aria-label="Quitar"><Trash2 className="h-3 w-3" /></button>
                </div>
              </div>
            ))}
            {settings.navigation.length < 10 ? (
              <button type="button" className="admin-btn admin-btn-xs" onClick={() => set("navigation", [...settings.navigation, { label: "", href: "/" }])}>
                <Plus className="h-3 w-3" /> Añadir enlace
              </button>
            ) : null}
            <p className="field-help">Máximo 10 enlaces. Usa rutas internas como /catalogo o /contacto.</p>
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
