import {
  Compass,
  Gem,
  Leaf,
  ShieldCheck,
  Sparkles,
  Truck,
  type LucideIcon,
} from "lucide-react";
import type { SectionDataMap } from "@atelier/shared";
import clsx from "clsx";
import { Reveal, RevealStagger, StaggerItem } from "@/components/reveal";

const ICONS: Record<string, LucideIcon> = {
  sparkles: Sparkles,
  leaf: Leaf,
  shield: ShieldCheck,
  truck: Truck,
  compass: Compass,
  gem: Gem,
};

const SPANS: Record<number, string[]> = {
  1: ["lg:col-span-6"],
  2: ["lg:col-span-4", "lg:col-span-2"],
  3: ["lg:col-span-3", "lg:col-span-3", "lg:col-span-6"],
  4: ["lg:col-span-4", "lg:col-span-2", "lg:col-span-2", "lg:col-span-4"],
  5: ["lg:col-span-2", "lg:col-span-2", "lg:col-span-2", "lg:col-span-3", "lg:col-span-3"],
  6: ["lg:col-span-2", "lg:col-span-2", "lg:col-span-2", "lg:col-span-3", "lg:col-span-3"],
};

export function Bento({ data }: { data: SectionDataMap["bento"] }) {
  const spans = SPANS[data.items.length] ?? [];

  return (
    <section className="shell section-pad">
      <Reveal className="max-w-3xl">
        <span className="eyebrow">{data.eyebrow || "La experiencia"}</span>
        <h2 className="display-lg mt-5 max-w-[18ch]">{data.title}</h2>
      </Reveal>

      <RevealStagger className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {data.items.map((item, index) => {
          const Icon = ICONS[item.icon] ?? Sparkles;
          const dark = item.tone === "dark";
          const accent = item.tone === "accent";
          return (
            <StaggerItem
              key={`${item.title}-${index}`}
              className={clsx("min-h-[13rem]", spans[index])}
            >
              <div
                className={clsx(
                  "flex h-full flex-col justify-between border p-6 transition-transform duration-500 hover:-translate-y-1",
                  dark && "border-ink bg-ink text-surface",
                  accent && "border-accent bg-accent text-[#181206]",
                  !dark && !accent && "border-line bg-surface/60 text-ink",
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <span
                    className={clsx(
                      "inline-flex h-9 w-9 items-center justify-center rounded-full border",
                      dark && "border-surface/25 text-accent",
                      accent && "border-ink/20 text-ink",
                      !dark && !accent && "border-ink/15 text-ink/70",
                    )}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.5} />
                  </span>
                  <span
                    className={clsx(
                      "text-[9px] font-semibold tabular-nums tracking-[0.2em]",
                      dark ? "text-surface/40" : accent ? "text-ink/45" : "text-ink/35",
                    )}
                  >
                    0{index + 1}
                  </span>
                </div>

                <div className="mt-8">
                  <h3 className="font-display text-[1.3rem] leading-tight tracking-tight">{item.title}</h3>
                  <p
                    className={clsx(
                      "mt-2 max-w-[34ch] text-[12.5px] leading-relaxed",
                      dark ? "text-surface/65" : accent ? "text-ink/70" : "text-muted",
                    )}
                  >
                    {item.text}
                  </p>
                </div>
              </div>
            </StaggerItem>
          );
        })}
      </RevealStagger>
    </section>
  );
}
