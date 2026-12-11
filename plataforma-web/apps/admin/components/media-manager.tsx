"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Copy, Loader2, RefreshCw, Search, Trash2, UploadCloud } from "lucide-react";
import { apiClient, errorMessage } from "@/lib/client";
import { ConfirmButton, EmptyState, Notice, PageHeader, Panel } from "@/components/ui";

type MediaItem = {
  id: string;
  url: string;
  originalName: string;
  width: number;
  height: number;
  size: number;
  createdAt: string;
};

type MediaResponse = {
  media: MediaItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

function humanSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MediaManager({ initialData }: { initialData: MediaResponse }) {
  const [items, setItems] = useState(initialData.media);
  const [page, setPage] = useState(initialData.page);
  const [total, setTotal] = useState(initialData.total);
  const [totalPages, setTotalPages] = useState(initialData.totalPages);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const firstRender = useRef(true);

  const load = useCallback(async (nextPage: number, term: string, append: boolean) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(nextPage), limit: "24" });
      if (term.trim()) params.set("q", term.trim());
      const data = await apiClient<MediaResponse>(`/api/admin/media?${params}`);
      setItems((current) => (append ? [...current, ...data.media] : data.media));
      setPage(data.page);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const timer = window.setTimeout(() => void load(1, search, false), 320);
    return () => window.clearTimeout(timer);
  }, [search, load]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function uploadFiles(files: FileList | File[]) {
    const list = Array.from(files);
    if (list.length === 0) return;
    setUploading(true);
    setError("");
    let uploaded = 0;
    for (const file of list) {
      try {
        const body = new FormData();
        body.append("file", file);
        await apiClient("/api/admin/media", { method: "POST", body });
        uploaded += 1;
      } catch (uploadError) {
        setError(`${file.name}: ${errorMessage(uploadError)}`);
      }
    }
    setUploading(false);
    if (uploaded > 0) {
      setNotice(`${uploaded} ${uploaded === 1 ? "imagen subida" : "imágenes subidas"} y convertidas a WebP.`);
      await load(1, search, false);
    }
    if (inputRef.current) inputRef.current.value = "";
  }

  async function remove(item: MediaItem) {
    setError("");
    try {
      await apiClient(`/api/admin/media/${item.id}`, { method: "DELETE" });
      setItems((current) => current.filter((media) => media.id !== item.id));
      setTotal((current) => Math.max(0, current - 1));
      setNotice("Imagen eliminada.");
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setNotice("URL copiada al portapapeles.");
    } catch {
      window.prompt("Copia la URL de la imagen", url);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Contenido"
        title="Multimedia"
        description="Sube imágenes optimizadas para el sitio. Todo se convierte a WebP y se sirve desde la API."
        actions={
          <button type="button" className="admin-btn admin-btn-primary" onClick={() => inputRef.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5" />}
            {uploading ? "Subiendo…" : "Subir imágenes"}
          </button>
        }
      />

      {notice ? <Notice tone="success" onClose={() => setNotice("")}>{notice}</Notice> : null}
      {error ? <Notice tone="error" onClose={() => setError("")}>{error}</Notice> : null}

      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={(event) => {
          if (event.target.files) void uploadFiles(event.target.files);
        }}
      />

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (event.dataTransfer.files) void uploadFiles(event.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center border border-dashed px-6 py-10 text-center transition-colors ${
          dragging ? "border-ink bg-black/[0.03]" : "border-line bg-panel/50"
        }`}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") inputRef.current?.click();
        }}
      >
        <UploadCloud className="h-6 w-6 text-muted" strokeWidth={1.4} />
        <p className="mt-3 text-[12.5px]">Arrastra imágenes aquí o haz clic para seleccionar.</p>
        <p className="mt-1 text-[10.5px] text-muted">JPG, PNG, WebP o AVIF · máximo 12 MB por archivo.</p>
      </div>

      <Panel>
        <div className="flex flex-wrap items-center gap-2 border-b border-line p-4">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={1.5} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nombre de archivo"
              className="admin-input pl-10"
            />
          </div>
          <button type="button" className="admin-btn admin-btn-xs" onClick={() => void load(1, search, false)} disabled={loading}>
            <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} /> Actualizar
          </button>
          <p className="ml-auto text-[11px] text-muted">{total} archivos</p>
        </div>

        {items.length === 0 && !loading ? (
          <EmptyState title="Sin imágenes todavía" text="Sube la primera imagen para usarla en productos o secciones." />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {items.map((item) => (
                <div key={item.id} className="group border border-line bg-surface">
                  <div className="relative aspect-square overflow-hidden">
                    <Image src={item.url} alt={item.originalName} fill sizes="(max-width: 640px) 50vw, 20vw" className="object-contain p-2" />
                  </div>
                  <div className="space-y-1 border-t border-line p-2">
                    <p className="truncate text-[10.5px]" title={item.originalName}>{item.originalName}</p>
                    <p className="text-[9px] uppercase tracking-[0.1em] text-muted">
                      {item.width}×{item.height} · {humanSize(item.size)}
                    </p>
                    <div className="flex gap-1 pt-1">
                      <button type="button" className="admin-btn admin-btn-xs flex-1" onClick={() => void copy(item.url)}>
                        <Copy className="h-3 w-3" /> URL
                      </button>
                      <ConfirmButton onConfirm={() => remove(item)} message="¿Eliminar esta imagen? Los productos que la usan perderán la referencia.">
                        <Trash2 className="h-3 w-3" />
                      </ConfirmButton>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {page < totalPages ? (
              <div className="flex justify-center border-t border-line p-4">
                <button type="button" className="admin-btn" onClick={() => void load(page + 1, search, true)} disabled={loading}>
                  {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  Cargar más ({total - items.length})
                </button>
              </div>
            ) : null}
          </>
        )}
      </Panel>
    </div>
  );
}
