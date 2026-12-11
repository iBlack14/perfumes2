import { apiServer } from "@/lib/api";
import { MediaManager } from "@/components/media-manager";

export const dynamic = "force-dynamic";

type MediaResponse = Parameters<typeof MediaManager>[0]["initialData"];

export default async function MediaPage() {
  const data = await apiServer<MediaResponse>("/api/admin/media?limit=24");
  return <MediaManager initialData={data} />;
}
