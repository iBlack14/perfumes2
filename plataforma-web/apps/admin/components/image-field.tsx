"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, RefreshCw, Upload, X } from "lucide-react";
import { apiClient, errorMessage } from "@/lib/client";
import { Modal, Notice } from "@/components/ui";

type MediaItem = {
  id: string;
  url: string;
  originalName: string;
  width: number;
  height: number;
};

export function ImageField({
  label,
  value,
  onChange,
  help,
  aspect = "aspect-[4/5]",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  help?: string;
  aspect?: string;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError("");
    apiClient<{ media: MediaItem[] }>("/api/admin/media?limit=48")
      .then((data) => setItems(data.media))
      .catch((loadError) => setError(errorMessage(loadError)))
      .finally(() => setLoading(false));
  }, [open]);

  async function upload(file: File) {
    setUploading(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const data = await apiClient<{ media: MediaItem }>("/api/admin/media", { method: "POST", body });
      setItems((current) => [data.media, ...current]);
      onChange(data.media.url);
      setOpen(false);
    } catch (uploadError) {
      setError(errorMessage(uploadError));
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="admin-label">{label}</span>
      <div className="flex items-start gap-3">
        <div className={`relative h-24 w-[4.7rem] shrink-0 overflow-hidden border border-line bg-surface ${aspect}`}>
          {value ? (
            <Image src={value} alt="" fill sizes="80px" className="object-contain p-1" />
          ) : (
            <div className="flex h-full items-center justify-center">
              <ImagePlus className="h-4 w-4 text-muted" strokeWidth={1.5} />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <input
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="/media/... o /uploads/..."
            className="admin-input"
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="admin-btn admin-btn-xs" onClick={() => setOpen(true)}>
              <ImagePlus className="h-3 w-3" /> Biblioteca
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-xs"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
              {uploading ? "Subiendo…" : "Subir"}
            </button>
            {value ? (
              <button type="button" className="admin-btn admin-btn-xs" onClick={() => onChange("")}>
                <X className="h-3 w-3" /> Quitar
              </button>
            ) : null}
          </div>
          {help ? <p className="field-help">{help}</p> : null}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
        }}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Biblioteca de imágenes" description="Elige una imagen o sube una nueva." wide>
        <div className="space-y-4">
          {error ? <Notice tone="error">{error}</Notice> : null}

          <div className="flex items-center justify-between">
            <button
              type="button"
              className="admin-btn admin-btn-xs"
              onClick={() => {
                setLoading(true);
                apiClient<{ media: MediaItem[] }>("/api/admin/media?limit=48")
                  .then((data) => setItems(data.media))
                  .catch((loadError) => setError(errorMessage(loadError)))
                  .finally(() => setLoading(false));
              }}
              disabled={loading}
            >
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} /> Actualizar
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-xs admin-btn-primary"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
              Subir imagen
            </button>
          </div>

          {loading && items.length === 0 ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="aspect-square skeleton" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <p className="py-10 text-center text-[12.5px] text-muted">
              Aún no hay imágenes. Sube la primera desde aquí.
            </p>
          ) : (
            <div className="grid max-h-[46vh] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onChange(item.url);
                    setOpen(false);
                  }}
                  className="group relative aspect-square overflow-hidden border border-line bg-surface transition-colors hover:border-ink"
                  title={item.originalName}
                >
                  <Image src={item.url} alt={item.originalName} fill sizes="160px" className="object-contain p-2" />
                  <span className="absolute inset-x-0 bottom-0 truncate bg-ink/70 px-1.5 py-1 text-[8px] uppercase tracking-[0.08em] text-surface opacity-0 transition-opacity group-hover:opacity-100">
                    {item.originalName}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
