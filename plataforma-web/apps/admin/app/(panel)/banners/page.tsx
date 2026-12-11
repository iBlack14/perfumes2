import { apiServer } from "@/lib/api";
import { BannersManager } from "@/components/banners-manager";

export const dynamic = "force-dynamic";

type Banner = Parameters<typeof BannersManager>[0]["initialItems"][number];

export default async function BannersPage() {
  const data = await apiServer<{ banners: Banner[] }>("/api/admin/content/banners");
  return <BannersManager initialItems={data.banners} />;
}
