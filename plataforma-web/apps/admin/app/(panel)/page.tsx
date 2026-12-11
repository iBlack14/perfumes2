import Link from "next/link";
import {
  ArrowUpRight,
  Boxes,
  CircleDollarSign,
  MessageSquare,
  Package,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { apiServer } from "@/lib/api";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { formatDateTime, formatPrice } from "@/lib/format";

export const dynamic = "force-dynamic";

type DashboardData = {
  stats: {
    products: number;
    published: number;
    outOfStock: number;
    brands: number;
    categories: number;
    revenueCents: number;
    newInquiries: number;
  };
  recentOrders: Array<{
    id: string;
    code: string;
    customerName: string;
    totalCents: number;
    status: string;
    createdAt: string;
  }>;
  recentInquiries: Array<{
    id: string;
    name: string;
    phone: string;
    message: string;
    status: string;
    createdAt: string;
  }>;
  lowStock: Array<{ id: string; name: string; slug: string; stock: number }>;
};

export default async function DashboardPage() {
  let data: DashboardData | null = null;
  let error = "";

  try {
    data = await apiServer<DashboardData>("/api/admin/dashboard");
  } catch (loadError) {
    error = (loadError as Error).message;
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <PageHeader title="Panel" eyebrow="Resumen" />
        <Panel>
          <div className="p-6">
            <p className="font-display text-xl">No pudimos cargar el resumen.</p>
            <p className="mt-2 text-[12.5px] text-muted">{error}</p>
          </div>
        </Panel>
      </div>
    );
  }

  const { stats } = data;
  const cards = [
    { label: "Productos", value: stats.products, hint: `${stats.published} publicados`, icon: Package },
    { label: "Marcas", value: stats.brands, hint: `${stats.categories} categorías`, icon: Sparkles },
    { label: "Agotados", value: stats.outOfStock, hint: "Requieren reposición", icon: ShieldAlert },
    { label: "Ingresos registrados", value: formatPrice(stats.revenueCents), hint: "Pedidos no cancelados", icon: CircleDollarSign },
  ];

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Resumen"
        title="Tu operación, de un vistazo."
        description="Estado del catálogo, pedidos recientes y consultas pendientes. Los datos se actualizan en tiempo real."
        actions={
          <>
            <Link href="/productos/nuevo" className="admin-btn admin-btn-primary">
              Nuevo producto
            </Link>
            <Link href="/contenido" className="admin-btn">
              Editar portada
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="admin-card p-5">
              <div className="flex items-start justify-between">
                <span className="micro text-muted">{card.label}</span>
                <Icon className="h-4 w-4 text-brass" strokeWidth={1.5} />
              </div>
              <p className="mt-4 font-display text-[1.9rem] leading-none tracking-tight">{card.value}</p>
              <p className="mt-1.5 text-[10.5px] text-muted">{card.hint}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.3fr_0.7fr]">
        <Panel
          title="Pedidos recientes"
          description="Últimos pedidos registrados desde la web."
          actions={
            <Link href="/pedidos" className="admin-btn admin-btn-xs">
              Ver todos
            </Link>
          }
        >
          {data.recentOrders.length === 0 ? (
            <p className="px-4 py-8 text-center text-[12.5px] text-muted">
              Aún no hay pedidos. Cuando un cliente confirme su selección aparecerá aquí.
            </p>
          ) : (
            <div className="admin-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Cliente</th>
                    <th>Total</th>
                    <th>Estado</th>
                    <th>Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <Link href="/pedidos" className="font-semibold hover:underline">
                          {order.code}
                        </Link>
                      </td>
                      <td>{order.customerName}</td>
                      <td className="tabular-nums">{formatPrice(order.totalCents)}</td>
                      <td>
                        <Badge status={order.status} />
                      </td>
                      <td className="whitespace-nowrap text-muted">{formatDateTime(order.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <div className="space-y-4">
          <Panel
            title="Consultas nuevas"
            description={`${stats.newInquiries} sin atender`}
            actions={
              <Link href="/consultas" className="admin-btn admin-btn-xs">
                Revisar
              </Link>
            }
          >
            {data.recentInquiries.length === 0 ? (
              <p className="px-4 py-6 text-center text-[12.5px] text-muted">Sin consultas por ahora.</p>
            ) : (
              <ul className="divide-y divide-line">
                {data.recentInquiries.slice(0, 4).map((inquiry) => (
                  <li key={inquiry.id} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-[12.5px] font-semibold">{inquiry.name}</p>
                      <Badge status={inquiry.status} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-muted">{inquiry.message}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Stock bajo" description="Entre 1 y 3 unidades.">
            {data.lowStock.length === 0 ? (
              <p className="px-4 py-6 text-center text-[12.5px] text-muted">Sin alertas de stock.</p>
            ) : (
              <ul className="divide-y divide-line">
                {data.lowStock.map((product) => (
                  <li key={product.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <Link href={`/productos/${product.id}`} className="line-clamp-1 text-[12px] hover:underline">
                      {product.name}
                    </Link>
                    <span className="shrink-0 text-[11px] font-semibold tabular-nums text-oxblood">{product.stock}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { href: "/contenido", label: "Secciones de portada", icon: Boxes },
          { href: "/multimedia", label: "Subir imágenes", icon: ArrowUpRight },
          { href: "/configuracion", label: "Datos de contacto", icon: MessageSquare },
          { href: "/usuarios", label: "Equipo y permisos", icon: ShieldAlert },
        ].map((shortcut) => {
          const Icon = shortcut.icon;
          return (
            <Link
              key={shortcut.href}
              href={shortcut.href}
              className="admin-card flex items-center justify-between gap-3 px-4 py-3.5 text-[12px] transition-colors hover:border-ink/30"
            >
              <span className="inline-flex items-center gap-2.5">
                <Icon className="h-4 w-4 text-muted" strokeWidth={1.5} />
                {shortcut.label}
              </span>
              <ArrowUpRight className="h-3.5 w-3.5 text-muted" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
