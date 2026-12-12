"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { Loader2, MessageCircle, Phone, Search, Trash2 } from "lucide-react";
import type { OrderStatus } from "@atelier/shared";
import { apiClient, errorMessage } from "@/lib/client";
import { Badge, ConfirmButton, EmptyState, Modal, Notice, PageHeader, Panel } from "@/components/ui";
import { formatDateTime, formatPrice } from "@/lib/format";

type OrderLine = {
  productId: string;
  variantId: string | null;
  name: string;
  variantName: string | null;
  priceCents: number;
  quantity: number;
  image: string;
};

type Order = {
  id: string;
  code: string;
  customerName: string;
  phone: string;
  email: string;
  note: string;
  paymentProvider: string;
  paymentProviderName: string;
  items: OrderLine[];
  subtotalCents: number;
  totalCents: number;
  status: OrderStatus;
  source: string;
  createdAt: string;
  updatedAt: string;
};

type OrdersResponse = {
  orders: Order[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  statusCounts: Record<string, number>;
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
};

const STATUS_ORDER: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

function waLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function OrdersManager({ initialData }: { initialData: OrdersResponse }) {
  const [data, setData] = useState(initialData);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(initialData.page);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<Order | null>(null);
  const [savingStatus, setSavingStatus] = useState(false);

  const load = useCallback(async (nextPage: number, nextStatus: string, term: string) => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ page: String(nextPage), limit: "20" });
      if (nextStatus) params.set("status", nextStatus);
      if (term.trim()) params.set("q", term.trim());
      const response = await apiClient<OrdersResponse>(`/api/admin/orders?${params}`);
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

  async function updateStatus(order: Order, next: OrderStatus) {
    setSavingStatus(true);
    setError("");
    try {
      await apiClient(`/api/admin/orders/${order.id}/status`, { method: "PATCH", body: { status: next } });
      setSelected((current) => (current && current.id === order.id ? { ...current, status: next } : current));
      setNotice(`Pedido ${order.code} → ${STATUS_LABELS[next]}`);
      await load(page, status, search);
    } catch (statusError) {
      setError(errorMessage(statusError));
    } finally {
      setSavingStatus(false);
    }
  }

  async function remove(order: Order) {
    setError("");
    try {
      await apiClient(`/api/admin/orders/${order.id}`, { method: "DELETE" });
      setSelected(null);
      setNotice("Pedido eliminado.");
      await load(page, status, search);
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operación"
        title="Pedidos"
        description="Pedidos registrados desde la web. Confirma, despacha y coordina por WhatsApp."
      />

      {notice ? <Notice tone="success" onClose={() => setNotice("")}>{notice}</Notice> : null}
      {error ? <Notice tone="error" onClose={() => setError("")}>{error}</Notice> : null}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {STATUS_ORDER.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setStatus(status === item ? "" : item);
              void load(1, status === item ? "" : item, search);
            }}
            className={`border px-3 py-3 text-left transition-colors ${status === item ? "border-ink bg-ink text-surface" : "border-line bg-panel hover:border-ink/40"}`}
          >
            <p className="text-[9px] font-bold uppercase tracking-[0.14em] opacity-70">{STATUS_LABELS[item]}</p>
            <p className="mt-1 font-display text-xl tabular-nums">{data.statusCounts[item] ?? 0}</p>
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
            <input className="admin-input pl-10" placeholder="Buscar por código, nombre, teléfono o correo" value={search} onChange={(event) => setSearch(event.target.value)} />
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

        {data.orders.length === 0 ? (
          <EmptyState title="Sin pedidos" text={status || search ? "No hay pedidos con ese filtro." : "Los pedidos que lleguen desde el sitio aparecerán aquí."} />
        ) : (
          <div className="admin-scroll">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Cliente</th>
                  <th>Artículos</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Fecha</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.orders.map((order) => (
                  <tr key={order.id} className="cursor-pointer" onClick={() => setSelected(order)}>
                    <td className="font-semibold">{order.code}</td>
                    <td>
                      <p>{order.customerName}</p>
                      <p className="text-[10.5px] text-muted">{order.phone}</p>
                    </td>
                    <td className="tabular-nums">{order.items.reduce((sum, line) => sum + line.quantity, 0)}</td>
                    <td className="whitespace-nowrap tabular-nums">{formatPrice(order.totalCents)}</td>
                    <td><Badge status={order.status} /></td>
                    <td className="whitespace-nowrap text-muted">{formatDateTime(order.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="admin-btn admin-btn-xs"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelected(order);
                        }}
                      >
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
          <p className="text-[11px] text-muted">{data.total} pedidos · página {data.page} de {data.totalPages}</p>
          <div className="flex gap-2">
            <button type="button" className="admin-btn admin-btn-xs" disabled={page <= 1 || loading} onClick={() => void load(page - 1, status, search)}>Anterior</button>
            <button type="button" className="admin-btn admin-btn-xs" disabled={page >= data.totalPages || loading} onClick={() => void load(page + 1, status, search)}>Siguiente</button>
          </div>
        </div>
      </Panel>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Pedido ${selected.code}` : "Pedido"}
        description={selected ? formatDateTime(selected.createdAt) : undefined}
        wide
        footer={
          selected ? (
            <>
              <ConfirmButton onConfirm={() => remove(selected)} message="¿Eliminar este pedido de forma permanente?">
                <Trash2 className="h-3 w-3" /> Eliminar
              </ConfirmButton>
              <select
                className="admin-input w-44"
                value={selected.status}
                disabled={savingStatus}
                onChange={(event) => void updateStatus(selected, event.target.value as OrderStatus)}
              >
                {STATUS_ORDER.map((item) => (
                  <option key={item} value={item}>{STATUS_LABELS[item]}</option>
                ))}
              </select>
              <a
                href={waLink(selected.phone, `Hola ${selected.customerName}, te escribimos sobre tu pedido ${selected.code} en la web.`)}
                target="_blank"
                rel="noreferrer"
                className="admin-btn admin-btn-accent"
              >
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="border border-line bg-surface p-3">
                <p className="admin-label mb-0">Cliente</p>
                <p className="mt-1 text-[12.5px]">{selected.customerName}</p>
              </div>
              <div className="border border-line bg-surface p-3">
                <p className="admin-label mb-0">Teléfono</p>
                <a href={`tel:${selected.phone}`} className="mt-1 inline-flex items-center gap-1.5 text-[12.5px] hover:underline">
                  <Phone className="h-3 w-3" /> {selected.phone}
                </a>
              </div>
              <div className="border border-line bg-surface p-3">
                <p className="admin-label mb-0">Correo</p>
                <p className="mt-1 truncate text-[12.5px]">{selected.email || "—"}</p>
              </div>
            </div>

            <div className="border border-line bg-surface p-3">
              <p className="admin-label mb-0">Método de pago elegido</p>
              <p className="mt-1 text-[12.5px]">{selected.paymentProviderName || "Pago coordinado"}</p>
              {selected.paymentProvider !== "coordinated" ? (
                <p className="mt-1 text-[10px] uppercase tracking-[0.12em] text-muted">Simulación · sin cobro</p>
              ) : null}
            </div>

            <div>
              <p className="admin-label">Artículos</p>
              <ul className="divide-y divide-line border border-line">
                {selected.items.map((line, index) => (
                  <li key={`${line.productId}-${index}`} className="flex items-center gap-3 p-2.5">
                    <div className="relative h-12 w-10 shrink-0 overflow-hidden border border-line bg-surface">
                      {line.image ? <Image src={line.image} alt="" fill sizes="40px" className="object-contain p-0.5" /> : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-[12px]">{line.name}</p>
                      <p className="text-[10px] text-muted">
                        {line.variantName ? `${line.variantName} · ` : ""}
                        {formatPrice(line.priceCents)} × {line.quantity}
                      </p>
                    </div>
                    <p className="text-[12px] font-semibold tabular-nums">{formatPrice(line.priceCents * line.quantity)}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-between border border-line bg-surface px-3 py-3">
              <span className="micro text-muted">Total</span>
              <span className="font-display text-xl">{formatPrice(selected.totalCents)}</span>
            </div>

            {selected.note ? (
              <div>
                <p className="admin-label">Nota del cliente</p>
                <p className="whitespace-pre-line border border-line bg-surface p-3 text-[12px] text-ink-soft">{selected.note}</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
