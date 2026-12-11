import { apiServer } from "@/lib/api";
import { OrdersManager } from "@/components/orders-manager";

export const dynamic = "force-dynamic";

type OrdersResponse = Parameters<typeof OrdersManager>[0]["initialData"];

export default async function OrdersPage() {
  const data = await apiServer<OrdersResponse>("/api/admin/orders?limit=20");
  return <OrdersManager initialData={data} />;
}
