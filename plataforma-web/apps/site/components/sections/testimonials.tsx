import { Star } from "lucide-react";
import type { SectionDataMap, SitePayload } from "@atelier/shared";
import { Reveal, RevealStagger, StaggerItem } from "@/components/reveal";

export function Testimonials({
  data,
  testimonials,
}: {
  data: SectionDataMap["testimonials"];
  testimonials: SitePayload["testimonials"];
}) {
  if (testimonials.length === 0) return null;

  return (
    <section className="border-y border-line bg-surface-deep/30">
      <div className="shell section-pad">
        <Reveal className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <span className="eyebrow">{data.eyebrow || "Voces"}</span>
            <h2 className="display-lg mt-5 max-w-[16ch]">{data.title}</h2>
          </div>
          <span className="micro text-muted">Opiniones verificadas</span>
        </Reveal>

        <RevealStagger className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {testimonials.map((testimonial) => (
            <StaggerItem key={testimonial.id}>
              <figure className="flex h-full flex-col border border-line bg-surface p-6">
                <div className="flex items-center gap-1 text-accent" aria-label={`${testimonial.rating} de 5`}>
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star
                      key={index}
                      className="h-3 w-3"
                      strokeWidth={1.2}
                      fill={index < testimonial.rating ? "currentColor" : "none"}
                    />
                  ))}
                </div>
                <blockquote className="mt-5 flex-1 font-display text-xl leading-snug tracking-tight">
                  “{testimonial.quote}”
                </blockquote>
                <figcaption className="mt-6 border-t border-line pt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em]">{testimonial.name}</p>
                  {testimonial.location ? (
                    <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-muted">
                      {testimonial.location}
                    </p>
                  ) : null}
                </figcaption>
              </figure>
            </StaggerItem>
          ))}
        </RevealStagger>
      </div>
    </section>
  );
}
