"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Mail, MessageCircle, Search, Trash2 } from "lucide-react";
import type { InquiryStatus } from "@atelier/shared";
import { apiClient, errorMessage } from "@/lib/client";
import { Badge, ConfirmButton, EmptyState, Modal, Notice, PageHeader, Panel } from "@/components/ui";
import { formatDateTime } from "@/lib/format";

type Inquiry = {
  id: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  productId: string | null;
  status: InquiryStatus;
  createdAt: string;
  updatedAt: string;
};

type InquiriesResponse = {
  inquiries: Inquiry[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

const STATUS_LABELS: Record<InquiryStatus, string> = {
  new: "Nueva",
  contacted: "Contactada",
  closed: "Cerrada",
};

const STATUS_ORDER: InquiryStatus[] = ["new", "contacted", "closed"];

function waLink(phone: string): string {
  return `https://wa.me/${phone.replace(/\D/g, "")}`;
}

export function InquiriesManager({ initialData }: { initialData: InquiriesResponse }) {
  const [data, setData] = useState(initialData);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(initialData.page);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<Inquiry | null>(null);

  const load = useCallback(async (nextPage: number, nextStatus: string, term: string) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(nextPage), limit: "20" });
      if (nextStatus) params.set("status", nextStatus);
      if (term.trim()) params.set("q", term.trim());
      const response = await apiClient<InquiriesResponse>(`/api/admin/inquiries?${params}`);
      setData(response);
      setPage(response.page);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function updateStatus(inquiry: Inquiry, next: InquiryStatus) {
    setError("");
    try {
      await apiClient(`/api/admin/inquiries/${inquiry.id}`, { method: "PATCH", body: { status: next } });
      setSelected((current) => (current && current.id === inquiry.id ? { ...current, status: next } : current));
      setNotice("Estado actualizado.");
      await load(page, status, search);
    } catch (statusError) {
      setError(errorMessage(statusError));
    }
  }

  async function remove(inquiry: Inquiry) {
    setError("");
    try {
      await apiClient(`/api/admin/inquiries/${inquiry.id}`, { method: "DELETE" });
      setSelected(null);
      setNotice("Consulta eliminada.");
      await load(page, status, search);
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operación"
        title="Consultas"
        description="Mensajes del formulario de contacto. Responde por WhatsApp o correo y marca el seguimiento."
      />

      {notice ? <Notice tone="success" onClose={() => setNotice("")}>{notice}</Notice> : null}
      {error ? <Notice tone="error" onClose={() => setError("")}>{error}</Notice> : null}

      <div className="flex flex-wrap gap-2">
        {STATUS_ORDER.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              const next = status === item ? "" : item;
              setStatus(next);
              void load(1, next, search);
            }}
            className={`admin-btn admin-btn-xs ${status === item ? "admin-btn-primary" : ""}`}
          >
            {STATUS_LABELS[item]}
          </button>
        ))}
      </div>

      <Panel>
        <form
          className="flex flex-col gap-2 border-b border-line p-4 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            void load(1, status, search);
          }}
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" strokeWidth={1.5} />
            <input className="admin-input pl-10" placeholder="Buscar por nombre, teléfono, correo o mensaje" value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <button type="submit" className="admin-btn admin-btn-primary" disabled={loading}>
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />} Buscar
          </button>
          {status || search ? (
            <button type="button" className="admin-btn" onClick={() => { setStatus(""); setSearch(""); void load(1, "", ""); }}>
              Limpiar
            </button>
          ) : null}
        </form>

        {data.inquiries.length === 0 ? (
          <EmptyState title="Sin consultas" text={status || search ? "No hay consultas con ese filtro." : "Los mensajes del formulario aparecerán aquí."} />
        ) : (
          <div className="admin-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Persona</th>
                  <th>Mensaje</th>
                  <th>Estado</th>
                  <th>Fecha</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.inquiries.map((inquiry) => (
                  <tr key={inquiry.id} className="cursor-pointer" onClick={() => setSelected(inquiry)}>
                    <td>
                      <p className="font-medium">{inquiry.name}</p>
                      <p className="text-[10.5px] text-muted">{inquiry.phone}</p>
                    </td>
                    <td className="max-w-md">
                      <p className="line-clamp-2 text-[12px] text-ink-soft">{inquiry.message}</p>
                    </td>
                    <td><Badge status={inquiry.status} /></td>
                    <td className="whitespace-nowrap text-muted">{formatDateTime(inquiry.createdAt)}</td>
                    <td>
                      <button type="button" className="admin-btn admin-btn-xs" onClick={(event) => { event.stopPropagation(); setSelected(inquiry); }}>
                        Ver
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
          <p className="text-[11px] text-muted">{data.total} consultas · página {data.page} de {data.totalPages}</p>
          <div className="flex gap-2">
            <button type="button" className="admin-btn admin-btn-xs" disabled={page <= 1 || loading} onClick={() => void load(page - 1, status, search)}>Anterior</button>
            <button type="button" className="admin-btn admin-btn-xs" disabled={page >= data.totalPages || loading} onClick={() => void load(page + 1, status, search)}>Siguiente</button>
          </div>
        </div>
      </Panel>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? selected.name : "Consulta"}
        description={selected ? formatDateTime(selected.createdAt) : undefined}
        footer={
          selected ? (
            <>
              <ConfirmButton onConfirm={() => remove(selected)} message="¿Eliminar esta consulta?">
                <Trash2 className="h-3 w-3" /> Eliminar
              </ConfirmButton>
              <select
                className="admin-input w-40"
                value={selected.status}
                onChange={(event) => void updateStatus(selected, event.target.value as InquiryStatus)}
              >
                {STATUS_ORDER.map((item) => (
                  <option key={item} value={item}>{STATUS_LABELS[item]}</option>
                ))}
              </select>
              <a href={waLink(selected.phone)} target="_blank" rel="noreferrer" className="admin-btn admin-btn-accent">
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="border border-line bg-surface p-3">
                <p className="admin-label mb-0">Teléfono</p>
                <p className="mt-1 text-[12.5px]">{selected.phone}</p>
              </div>
              <div className="border border-line bg-surface p-3">
                <p className="admin-label mb-0">Correo</p>
                <p className="mt-1 flex items-center gap-1.5 truncate text-[12.5px]">
                  <Mail className="h-3 w-3 text-muted" /> {selected.email || "—"}
                </p>
              </div>
            </div>

            <div>
              <p className="admin-label">Mensaje</p>
              <p className="whitespace-pre-line border border-line bg-surface p-3 text-[12.5px] leading-relaxed text-ink-soft">
                {selected.message}
              </p>
            </div>

            {selected.email ? (
              <a href={`mailto:${selected.email}?subject=Respuesta%20a%20tu%20consulta`} className="admin-btn">
                <Mail className="h-3.5 w-3.5" /> Responder por correo
              </a>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
