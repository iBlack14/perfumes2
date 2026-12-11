"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, Loader2, Plus, Save, Trash2 } from "lucide-react";
import type { Gender, ProductStatus, PublicProduct } from "@atelier/shared";
import { apiClient, errorMessage } from "@/lib/client";
import { ImageField } from "@/components/image-field";
import { ConfirmButton, Notice, Panel, Spinner } from "@/components/ui";
import { centsToInput, parsePriceToCents, slugPreview } from "@/lib/format";

type AdminProduct = PublicProduct & { sku: string };

type BrandOption = { id: string; name: string };
type CategoryOption = { id: string; name: string };

type VariantDraft = {
  key: string;
  name: string;
  sizeMl: string;
  price: string;
  stock: string;
  sku: string;
};

type FormState = {
  name: string;
  slug: string;
  brandId: string;
  categoryId: string;
  description: string;
  price: string;
  compareAt: string;
  stock: string;
  sku: string;
  status: ProductStatus;
  featured: boolean;
  isNew: boolean;
  gender: Gender;
  family: string;
  concentration: string;
  sizeMl: string;
  decantAvailable: boolean;
  seoTitle: string;
  seoDescription: string;
  images: string[];
  variants: VariantDraft[];
};

function toDraft(product?: AdminProduct): FormState {
  if (!product) {
    return {
      name: "",
      slug: "",
      brandId: "",
      categoryId: "",
      description: "",
      price: "",
      compareAt: "",
      stock: "0",
      sku: "",
      status: "published",
      featured: false,
      isNew: false,
      gender: "unisex",
      family: "",
      concentration: "",
      sizeMl: "",
      decantAvailable: false,
      seoTitle: "",
      seoDescription: "",
      images: [],
      variants: [],
    };
  }
  return {
    name: product.name,
    slug: product.slug,
    brandId: product.brand.id,
    categoryId: product.category?.id ?? "",
    description: product.description,
    price: centsToInput(product.priceCents),
    compareAt: centsToInput(product.compareAtPriceCents),
    stock: String(product.stock),
    sku: product.sku,
    status: product.status as ProductStatus,
    featured: product.featured,
    isNew: product.isNew,
    gender: product.gender,
    family: product.family,
    concentration: product.concentration,
    sizeMl: product.sizeMl ? String(product.sizeMl) : "",
    decantAvailable: product.decantAvailable,
    seoTitle: product.seoTitle ?? "",
    seoDescription: product.seoDescription ?? "",
    images: product.images.length > 0 ? [...product.images] : [""],
    variants: product.variants.map((variant) => ({
      key: variant.id,
      name: variant.name,
      sizeMl: variant.sizeMl ? String(variant.sizeMl) : "",
      price: centsToInput(variant.priceCents),
      stock: String(variant.stock),
      sku: variant.sku ?? "",
    })),
  };
}

export function ProductForm({
  product,
  brands,
  categories,
}: {
  product?: AdminProduct;
  brands: BrandOption[];
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(() => toDraft(product));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [issues, setIssues] = useState<string[]>([]);
  const editing = Boolean(product);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const setVariant = (key: string, patch: Partial<VariantDraft>) => {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant) => (variant.key === key ? { ...variant, ...patch } : variant)),
    }));
  };

  async function save() {
    if (saving) return;
    setError("");
    setIssues([]);

    if (!form.name.trim()) return setError("El nombre es obligatorio");
    if (!form.brandId) return setError("Selecciona una marca");

    const images = form.images.map((image) => image.trim()).filter(Boolean);
    const payload = {
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      brandId: form.brandId,
      categoryId: form.categoryId || null,
      description: form.description.trim(),
      priceCents: parsePriceToCents(form.price),
      compareAtPriceCents: parsePriceToCents(form.compareAt),
      stock: Math.max(0, Number(form.stock) || 0),
      sku: form.sku.trim(),
      status: form.status,
      featured: form.featured,
      isNew: form.isNew,
      images,
      gender: form.gender,
      family: form.family.trim(),
      concentration: form.concentration.trim(),
      sizeMl: form.sizeMl ? Math.max(1, Number(form.sizeMl) || 1) : null,
      decantAvailable: form.decantAvailable,
      seoTitle: form.seoTitle.trim(),
      seoDescription: form.seoDescription.trim(),
      variants: form.variants
        .filter((variant) => variant.name.trim())
        .map((variant) => ({
          ...(product && !variant.key.startsWith("new-") ? { id: variant.key } : {}),
          name: variant.name.trim(),
          sizeMl: variant.sizeMl ? Math.max(1, Number(variant.sizeMl) || 1) : null,
          priceCents: parsePriceToCents(variant.price) ?? 0,
          stock: Math.max(0, Number(variant.stock) || 0),
          sku: variant.sku.trim() || variant.name.trim(),
        })),
    };

    setSaving(true);
    try {
      if (product) {
        await apiClient(`/api/admin/catalog/products/${product.id}`, { method: "PUT", body: payload });
      } else {
        await apiClient("/api/admin/catalog/products", { method: "POST", body: payload });
      }
      router.push("/productos");
      router.refresh();
    } catch (saveError) {
      setError(errorMessage(saveError));
      const details = (saveError as { issues?: Array<{ message: string }> }).issues;
      if (details) setIssues(details.map((issue) => issue.message));
      setSaving(false);
    }
  }

  async function remove() {
    if (!product) return;
    try {
      await apiClient(`/api/admin/catalog/products/${product.id}`, { method: "DELETE" });
      router.push("/productos");
      router.refresh();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-line pb-5 md:flex-row md:items-end md:justify-between">
        <div>
          <Link href="/productos" className="micro inline-flex items-center gap-1.5 text-muted hover:text-ink">
            <ArrowLeft className="h-3 w-3" /> Productos
          </Link>
          <h1 className="font-display mt-2 text-[clamp(1.7rem,3vw,2.4rem)] leading-tight tracking-tight">
            {editing ? product?.name : "Nuevo producto"}
          </h1>
          {editing ? (
            <p className="mt-1 text-[11px] text-muted">
              /producto/{product?.slug} · {product?.brand.name}
            </p>
          ) : (
            <p className="mt-1 text-[11px] text-muted">Completa los datos esenciales. Podrás ajustar el resto luego.</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {editing ? <ConfirmButton onConfirm={remove} message="¿Eliminar este producto de forma permanente?">Eliminar</ConfirmButton> : null}
          <button type="button" onClick={() => void save()} className="admin-btn admin-btn-primary" disabled={saving}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {saving ? "Guardando…" : "Guardar producto"}
          </button>
        </div>
      </div>

      {error ? (
        <Notice tone="error" onClose={() => setError("")}>
          <span>{error}</span>
          {issues.length > 0 ? (
            <ul className="mt-1 list-disc pl-4 text-[11px]">
              {issues.map((issue, index) => (
                <li key={index}>{issue}</li>
              ))}
            </ul>
          ) : null}
        </Notice>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1.55fr_0.9fr]">
        <div className="space-y-4">
          <Panel title="Información principal">
            <div className="space-y-4 p-4">
              <div>
                <label className="admin-label" htmlFor="name">Nombre *</label>
                <input
                  id="name"
                  className="admin-input"
                  value={form.name}
                  onChange={(event) => set("name", event.target.value)}
                  maxLength={180}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="admin-label" htmlFor="slug">Slug (URL)</label>
                  <input
                    id="slug"
                    className="admin-input"
                    value={form.slug}
                    onChange={(event) => set("slug", slugPreview(event.target.value))}
                    placeholder={slugPreview(form.name) || "nombre-del-producto"}
                  />
                  <p className="field-help">Se genera desde el nombre si lo dejas vacío.</p>
                </div>
                <div>
                  <label className="admin-label" htmlFor="sku">Código / SKU</label>
                  <input id="sku" className="admin-input" value={form.sku} onChange={(event) => set("sku", event.target.value)} />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="admin-label" htmlFor="brand">Marca *</label>
                  <select id="brand" className="admin-input" value={form.brandId} onChange={(event) => set("brandId", event.target.value)}>
                    <option value="">Selecciona una marca</option>
                    {brands.map((brand) => (
                      <option key={brand.id} value={brand.id}>{brand.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="admin-label" htmlFor="category">Categoría</label>
                  <select id="category" className="admin-input" value={form.categoryId} onChange={(event) => set("categoryId", event.target.value)}>
                    <option value="">Sin categoría</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="admin-label" htmlFor="description">Descripción</label>
                <textarea
                  id="description"
                  className="admin-input"
                  rows={5}
                  value={form.description}
                  onChange={(event) => set("description", event.target.value)}
                  maxLength={6000}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="admin-label" htmlFor="gender">Género</label>
                  <select id="gender" className="admin-input" value={form.gender} onChange={(event) => set("gender", event.target.value as Gender)}>
                    <option value="hombre">Hombre</option>
                    <option value="mujer">Mujer</option>
                    <option value="unisex">Unisex</option>
                    <option value="nino">Niño</option>
                  </select>
                </div>
                <div>
                  <label className="admin-label" htmlFor="family">Familia olfativa</label>
                  <input id="family" className="admin-input" value={form.family} onChange={(event) => set("family", event.target.value)} placeholder="Amaderada, oriental…" />
                </div>
                <div>
                  <label className="admin-label" htmlFor="concentration">Concentración</label>
                  <input id="concentration" className="admin-input" value={form.concentration} onChange={(event) => set("concentration", event.target.value)} placeholder="Eau de Parfum" />
                </div>
              </div>
            </div>
          </Panel>

          <Panel title="Imágenes" description="La primera imagen se usa como principal.">
            <div className="space-y-4 p-4">
              {form.images.map((image, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className="flex-1">
                    <ImageField
                      label={`Imagen ${index + 1}`}
                      value={image}
                      onChange={(value) =>
                        set("images", form.images.map((current, position) => (position === index ? value : current)))
                      }
                    />
                  </div>
                  {form.images.length > 1 ? (
                    <button
                      type="button"
                      className="admin-btn admin-btn-xs mt-6"
                      onClick={() => set("images", form.images.filter((_, position) => position !== index))}
                      aria-label="Quitar imagen"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  ) : null}
                </div>
              ))}
              {form.images.length < 6 ? (
                <button type="button" className="admin-btn admin-btn-xs" onClick={() => set("images", [...form.images, ""])}>
                  <Plus className="h-3 w-3" /> Añadir imagen
                </button>
              ) : null}
            </div>
          </Panel>

          <Panel title="Variantes / presentaciones" description="Decants o tamaños con precio y stock propio.">
            <div className="space-y-3 p-4">
              {form.variants.length === 0 ? (
                <p className="text-[12px] text-muted">Sin variantes. El producto usará su precio y stock generales.</p>
              ) : (
                form.variants.map((variant) => (
                  <div key={variant.key} className="grid gap-2 border border-line bg-surface p-3 sm:grid-cols-[1.4fr_0.8fr_0.9fr_0.7fr_1fr_auto]">
                    <input className="admin-input" placeholder="Nombre (2 ml)" value={variant.name} onChange={(event) => setVariant(variant.key, { name: event.target.value })} />
                    <input className="admin-input" placeholder="ml" inputMode="numeric" value={variant.sizeMl} onChange={(event) => setVariant(variant.key, { sizeMl: event.target.value })} />
                    <input className="admin-input" placeholder="Precio" inputMode="decimal" value={variant.price} onChange={(event) => setVariant(variant.key, { price: event.target.value })} />
                    <input className="admin-input" placeholder="Stock" inputMode="numeric" value={variant.stock} onChange={(event) => setVariant(variant.key, { stock: event.target.value })} />
                    <input className="admin-input" placeholder="SKU" value={variant.sku} onChange={(event) => setVariant(variant.key, { sku: event.target.value })} />
                    <button
                      type="button"
                      className="admin-btn admin-btn-xs"
                      onClick={() => set("variants", form.variants.filter((current) => current.key !== variant.key))}
                      aria-label="Quitar variante"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))
              )}
              <button
                type="button"
                className="admin-btn admin-btn-xs"
                onClick={() =>
                  set("variants", [
                    ...form.variants,
                    { key: `new-${Date.now()}`, name: "", sizeMl: "", price: "", stock: "0", sku: "" },
                  ])
                }
              >
                <Plus className="h-3 w-3" /> Añadir variante
              </button>
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Publicación">
            <div className="space-y-4 p-4">
              <div>
                <label className="admin-label" htmlFor="status">Estado</label>
                <select id="status" className="admin-input" value={form.status} onChange={(event) => set("status", event.target.value as ProductStatus)}>
                  <option value="published">Publicado</option>
                  <option value="draft">Borrador</option>
                  <option value="archived">Archivado</option>
                </select>
              </div>
              <label className="flex items-center gap-2.5 text-[12px]">
                <input type="checkbox" checked={form.featured} onChange={(event) => set("featured", event.target.checked)} className="h-3.5 w-3.5 accent-[var(--ink)]" />
                Destacar en la portada
              </label>
              <label className="flex items-center gap-2.5 text-[12px]">
                <input type="checkbox" checked={form.isNew} onChange={(event) => set("isNew", event.target.checked)} className="h-3.5 w-3.5 accent-[var(--ink)]" />
                Marcar como nuevo
              </label>
              <label className="flex items-center gap-2.5 text-[12px]">
                <input type="checkbox" checked={form.decantAvailable} onChange={(event) => set("decantAvailable", event.target.checked)} className="h-3.5 w-3.5 accent-[var(--ink)]" />
                Decants disponibles
              </label>
            </div>
          </Panel>

          <Panel title="Precio y stock">
            <div className="space-y-4 p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="admin-label" htmlFor="price">Precio (PEN)</label>
                  <input id="price" className="admin-input" inputMode="decimal" value={form.price} onChange={(event) => set("price", event.target.value)} placeholder="Vacío = consultar" />
                </div>
                <div>
                  <label className="admin-label" htmlFor="stock">Stock</label>
                  <input id="stock" className="admin-input" inputMode="numeric" value={form.stock} onChange={(event) => set("stock", event.target.value)} />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="admin-label" htmlFor="compareAt">Precio anterior</label>
                  <input id="compareAt" className="admin-input" inputMode="decimal" value={form.compareAt} onChange={(event) => set("compareAt", event.target.value)} />
                </div>
                <div>
                  <label className="admin-label" htmlFor="sizeMl">Tamaño (ml)</label>
                  <input id="sizeMl" className="admin-input" inputMode="numeric" value={form.sizeMl} onChange={(event) => set("sizeMl", event.target.value)} />
                </div>
              </div>
              <p className="field-help">Si el precio queda vacío, el sitio muestra “Consultar precio”.</p>

              {form.images[0] ? (
                <div className="relative mt-2 aspect-[4/5] overflow-hidden border border-line bg-surface">
                  <Image src={form.images[0]} alt="" fill sizes="280px" className="object-contain p-4 mix-blend-multiply" />
                </div>
              ) : null}
            </div>
          </Panel>

          <Panel title="SEO">
            <div className="space-y-3 p-4">
              <div>
                <label className="admin-label" htmlFor="seoTitle">Título SEO</label>
                <input id="seoTitle" className="admin-input" value={form.seoTitle} onChange={(event) => set("seoTitle", event.target.value)} maxLength={180} />
              </div>
              <div>
                <label className="admin-label" htmlFor="seoDescription">Descripción SEO</label>
                <textarea id="seoDescription" className="admin-input" rows={3} value={form.seoDescription} onChange={(event) => set("seoDescription", event.target.value)} maxLength={320} />
              </div>
            </div>
          </Panel>

          {saving ? (
            <p className="flex items-center gap-2 text-[11px] text-muted">
              <Spinner /> Guardando cambios…
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
