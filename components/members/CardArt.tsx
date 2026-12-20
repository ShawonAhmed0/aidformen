import Image from "next/image";

import { membershipCopy } from "@/lib/i18n/membership";
import { cn } from "@/lib/utils";

/**
 * A blank member card, laid out like the front that drawIdCard prints
 * (lib/members/id-card.ts), to show what a plan comes with. Plain CSS sized in
 * cqw, so it scales with its box and the page needs no canvas. Decorative:
 * the page says in words which card it is.
 */
export function CardArt({ locale, lifetime, className }: { locale: "bn" | "en"; lifetime: boolean; className?: string }) {
  const t = membershipCopy[locale].card;

  return (
    <div aria-hidden="true" className={cn("@container select-none", className)}>
      <div
        className={cn(
          "relative flex aspect-[1012/638] w-full flex-col overflow-hidden rounded-[4cqw] bg-white shadow-xl",
          lifetime ? "ring-[0.9cqw] ring-ochre-400 ring-inset" : "ring-1 ring-brand-900/15"
        )}
      >
        <div
          className={cn(
            "flex h-[24%] items-center gap-[3cqw] px-[4.5cqw] text-white",
            lifetime ? "rounded-t-[4cqw] border-[0.9cqw] border-ochre-400 bg-brand-950" : "bg-brand-900"
          )}
        >
          <Image src="/logo (1).png" alt="" width={40} height={40} className="size-[10cqw] shrink-0 rounded-full" />
          <span className="min-w-0 flex-1 truncate font-display text-[4.4cqw] font-semibold">{t.org}</span>
          <span
            className={cn(
              "shrink-0 rounded-full px-[2.4cqw] py-[0.6cqw] text-[3.2cqw] font-semibold",
              lifetime ? "bg-ochre-400 text-brand-950" : "bg-white text-brand-900"
            )}
          >
            {lifetime ? t.kind.lifetime : t.kind.general}
          </span>
        </div>

        <div className="flex flex-1 gap-[4.5cqw] px-[4.7cqw] pt-[4cqw]">
          <div
            className={cn(
              "relative h-[33cqw] w-[26cqw] shrink-0 overflow-hidden rounded-[1.8cqw] border-[0.4cqw] bg-brand-50",
              lifetime ? "border-ochre-400" : "border-ink-200"
            )}
          >
            <span className="absolute top-[6cqw] left-1/2 size-[11cqw] -translate-x-1/2 rounded-full bg-brand-200" />
            <span className="absolute top-[19.5cqw] left-1/2 h-[18cqw] w-[20cqw] -translate-x-1/2 rounded-t-full bg-brand-200" />
          </div>
          <div className="h-[33cqw] min-w-0 flex-1 pt-[1.5cqw]">
            <span className="block h-[3.4cqw] w-4/5 rounded-full bg-ink-300" />
            <span className="mt-[2.2cqw] block h-[2cqw] w-1/2 rounded-full bg-ink-200" />
            <span className="mt-[6cqw] block font-mono text-[4.8cqw] leading-none font-semibold text-brand-900">
              AFM-••••-•••••
            </span>
            <span className="mt-[6cqw] flex gap-[3cqw]">
              {[0, 1, 2].map((i) => (
                <span key={i} className="flex-1 space-y-[1.4cqw]">
                  <span className="block h-[1.4cqw] w-2/3 rounded-full bg-ink-200" />
                  <span className="block h-[2.2cqw] rounded-full bg-ink-300" />
                </span>
              ))}
            </span>
          </div>
        </div>
        <div className={cn("h-[3%]", lifetime ? "bg-ochre-500" : "bg-brand-700")} />
      </div>
    </div>
  );
}
