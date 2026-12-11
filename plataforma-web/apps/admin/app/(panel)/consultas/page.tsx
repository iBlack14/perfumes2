import { apiServer } from "@/lib/api";
import { InquiriesManager } from "@/components/inquiries-manager";

export const dynamic = "force-dynamic";

type InquiriesResponse = Parameters<typeof InquiriesManager>[0]["initialData"];

export default async function InquiriesPage() {
  const data = await apiServer<InquiriesResponse>("/api/admin/inquiries?limit=20");
  return <InquiriesManager initialData={data} />;
}
