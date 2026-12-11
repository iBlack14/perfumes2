import { Plus } from "lucide-react";
import type { SectionDataMap } from "@atelier/shared";
import { Reveal } from "@/components/reveal";

export function Faq({ data }: { data: SectionDataMap["faq"] }) {
  return (
    <section className="shell section-pad">
      <div className="grid gap-10 lg:grid-cols-12">
        <Reveal className="lg:col-span-4">
          <span className="eyebrow">{data.eyebrow || "Dudas"}</span>
          <h2 className="display-lg mt-5 max-w-[12ch]">{data.title}</h2>
        </Reveal>
        <div className="lg:col-span-7 lg:col-start-6">
          {data.items.map((item, index) => (
            <details key={index} className="group border-b border-line py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6">
                <span className="font-display text-lg leading-snug tracking-tight">{item.question}</span>
                <Plus
                  className="h-4 w-4 shrink-0 text-muted transition-transform duration-300 group-open:rotate-45"
                  strokeWidth={1.5}
                />
              </summary>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-soft">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
