import Link from "next/link";
import { Download, ScrollText, ShieldCheck } from "lucide-react";
import { apiServer } from "@/lib/api";
import { EmptyState, PageHeader, Panel } from "@/components/ui";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

type ActivityRow = {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  meta: Record<string, unknown> | null;
  ip: string;
  createdAt: string;
  userName: string | null;
  userEmail: string | null;
};

type ActivityResponse = {
  activity: ActivityRow[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

const ACTION_LABELS: Record<string, string> = {
  create: "Creó",
  update: "Actualizó",
  delete: "Eliminó",
  publish: "Publicó",
  update_status: "Cambió estado",
  reset_password: "Restableció contraseña",
  login: "Inició sesión",
  logout: "Cerró sesión",
};

const ENTITY_LABELS: Record<string, string> = {
  product: "producto",
  brand: "marca",
  category: "categoría",
  section: "sección",
  settings: "configuración",
  page: "página",
  banner: "banner",
  testimonial: "testimonio",
  order: "pedido",
  inquiry: "consulta",
  media: "archivo",
  user: "usuario",
};

export default async function ActivityPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const entity = one(params.entity);
  const action = one(params.action);
  const page = Math.max(1, Number(one(params.page)) || 1);

  const query = new URLSearchParams({ page: String(page), limit: "30" });
  if (entity) query.set("entity", entity);
  if (action) query.set("action", action);

  let data: ActivityResponse | null = null;
  let error = "";
  try {
    data = await apiServer<ActivityResponse>(`/api/admin/activity?${query}`);
  } catch (loadError) {
    error = (loadError as Error).message;
  }

  const entityOptions = Object.keys(ENTITY_LABELS);
  const actionOptions = Object.keys(ACTION_LABELS);

  function href(next: number) {
    const nextQuery = new URLSearchParams({ page: String(next) });
    if (entity) nextQuery.set("entity", entity);
    if (action) nextQuery.set("action", action);
    return `/actividad?${nextQuery}`;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sistema"
        title="Actividad"
        description="Registro de auditoría de todo lo que ocurre en el panel: quién, qué, cuándo y desde qué IP."
        actions={
          <a href="/api/admin/backup" download className="admin-btn admin-btn-primary">
            <Download className="h-3.5 w-3.5" /> Descargar respaldo JSON
          </a>
        }
      />

      <div className="flex items-start gap-2.5 border border-sage/30 bg-sage/10 px-3 py-2.5 text-[11.5px] text-sage">
        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <p>
          El respaldo incluye configuración, secciones, páginas, banners, testimonios, marcas, categorías y productos.
          Guárdalo en un lugar seguro y fuera del servidor.
        </p>
      </div>

      {error ? (
        <Panel>
          <p className="p-6 text-[12.5px] text-oxblood">{error}</p>
        </Panel>
      ) : !data || data.activity.length === 0 ? (
        <Panel>
          <EmptyState
            title="Sin actividad registrada"
            text="Las acciones del equipo aparecerán aquí a medida que usen el panel."
          />
        </Panel>
      ) : (
        <Panel>
          <form method="GET" className="flex flex-col gap-2 border-b border-line p-4 sm:flex-row sm:items-center">
            <select name="entity" defaultValue={entity} className="admin-input sm:w-44" aria-label="Entidad">
              <option value="">Todas las entidades</option>
              {entityOptions.map((key) => (
                <option key={key} value={key}>{ENTITY_LABELS[key]}</option>
              ))}
            </select>
            <select name="action" defaultValue={action} className="admin-input sm:w-44" aria-label="Acción">
              <option value="">Todas las acciones</option>
              {actionOptions.map((key) => (
                <option key={key} value={key}>{ACTION_LABELS[key]}</option>
              ))}
            </select>
            <button type="submit" className="admin-btn admin-btn-primary">Filtrar</button>
            {entity || action ? (
              <Link href="/actividad" className="admin-btn">Limpiar</Link>
            ) : null}
            <p className="ml-auto text-[11px] text-muted">{data.total} registros</p>
          </form>

          <ul className="divide-y divide-line">
            {data.activity.map((row) => (
              <li key={row.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center border border-line bg-surface">
                    <ScrollText className="h-3.5 w-3.5 text-brass" strokeWidth={1.5} />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] leading-relaxed">
                      <strong>{row.userName ?? "Sistema"}</strong>{" "}
                      <span className="text-muted">{ACTION_LABELS[row.action] ?? row.action}</span>{" "}
                      <span>{ENTITY_LABELS[row.entity] ?? row.entity}</span>
                    </p>
                    <p className="mt-0.5 truncate text-[10.5px] text-muted">
                      {row.userEmail ?? "sin usuario"} · IP {row.ip || "—"}
                      {row.entityId ? ` · ${row.entityId.slice(0, 8)}` : ""}
                    </p>
                    {row.meta && Object.keys(row.meta).length > 0 ? (
                      <p className="mt-1 text-[10.5px] text-muted">
                        {Object.entries(row.meta)
                          .filter(([, value]) => value !== "" && value !== null && value !== undefined)
                          .slice(0, 4)
                          .map(([key, value]) => `${key}: ${String(value)}`)
                          .join(" · ")}
                      </p>
                    ) : null}
                  </div>
                </div>
                <time className="shrink-0 text-[10.5px] text-muted">{formatDateTime(row.createdAt)}</time>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
            <p className="text-[11px] text-muted">Página {data.page} de {data.totalPages}</p>
            <div className="flex gap-2">
              <Link
                href={href(Math.max(1, data.page - 1))}
                aria-disabled={data.page <= 1}
                className={`admin-btn admin-btn-xs ${data.page <= 1 ? "pointer-events-none opacity-40" : ""}`}
              >
                Anterior
              </Link>
              <Link
                href={href(Math.min(data.totalPages, data.page + 1))}
                aria-disabled={data.page >= data.totalPages}
                className={`admin-btn admin-btn-xs ${data.page >= data.totalPages ? "pointer-events-none opacity-40" : ""}`}
              >
                Siguiente
              </Link>
            </div>
          </div>
        </Panel>
      )}
    </div>
  );
}
