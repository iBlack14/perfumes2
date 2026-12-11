import { apiServer } from "@/lib/api";
import { TestimonialsManager } from "@/components/testimonials-manager";

export const dynamic = "force-dynamic";

type Testimonial = Parameters<typeof TestimonialsManager>[0]["initialItems"][number];

export default async function TestimonialsPage() {
  const data = await apiServer<{ testimonials: Testimonial[] }>("/api/admin/content/testimonials");
  return <TestimonialsManager initialItems={data.testimonials} />;
}
