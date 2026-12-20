import { Check, Minus } from "lucide-react";

import { membershipCopy } from "@/lib/i18n/membership";
import { memberPlans, type MemberPlan } from "@/lib/types/members";
import { cn } from "@/lib/utils";

/** Filled in the colours of the card each plan comes with (the samples on /membership). */
const chosen: Record<MemberPlan, string> = {
  free: "border-brand-700 bg-brand-700",
  general: "border-brand-900 bg-brand-900",
  lifetime: "border-gold-400 bg-brand-950",
};

/** The card that comes with the plan, in miniature: a digital pass, the navy card, the gold one. */
function CardChip({ plan, on }: { plan: MemberPlan; on: boolean }) {
  const look: Record<MemberPlan, { card: string; band: string; photo: string; line: string }> = {
    free: {
      card: cn("bg-white", on ? "border-white/60" : "border-brand-200"),
      band: "bg-brand-50",
      photo: "bg-brand-200",
      line: "bg-ink-300",
    },
    general: {
      card: cn("bg-linear-to-br from-brand-700 to-brand-950", on ? "border-white/60" : "border-brand-800"),
      band: "bg-brand-950/60",
      photo: "bg-ink-100",
      line: "bg-brand-200",
    },
    lifetime: {
      card: "border-gold-600 bg-linear-to-br from-gold-300 via-gold-100 to-gold-500",
      band: "bg-brand-950",
      photo: "bg-gold-50",
      line: "bg-gold-700",
    },
  };
  const c = look[plan];
  return (
    <span aria-hidden="true" className={cn("relative h-8 w-12 shrink-0 overflow-hidden rounded-md border", c.card)}>
      <span className={cn("absolute inset-x-0 top-0 h-2", plan === "free" ? "border-b border-brand-100 bg-white" : c.band)} />
      <span className={cn("absolute top-3 left-1 h-3.5 w-3 rounded-[2px]", c.photo)} />
      <span className={cn("absolute top-3.5 left-5 h-0.5 w-4 rounded-full", c.line)} />
      <span className={cn("absolute top-5 left-5 h-0.5 w-2.5 rounded-full", c.line)} />
      {/* The QR: the free pass has none. */}
      {plan !== "free" && <span className="absolute right-1 bottom-1 size-2.5 rounded-[1px] bg-white ring-1 ring-brand-950/20" />}
    </span>
  );
}

/** The three plans as a radio group, with what the chosen one includes. */
export function PlanPicker({
  locale,
  plan,
  prices,
  onChange,
}: {
  locale: "bn" | "en";
  plan: MemberPlan;
  prices: Record<MemberPlan, string>;
  onChange: (plan: MemberPlan) => void;
}) {
  const t = membershipCopy[locale];

  return (
    <fieldset>
      <legend className="font-display text-lg font-semibold text-brand-900">{t.join.plan}</legend>
      <div className="mt-2.5 grid gap-2 sm:grid-cols-3 sm:gap-3">
        {memberPlans.map((option) => {
          const on = plan === option;
          return (
            <label
              key={option}
              className={cn(
                "relative flex min-h-15 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 transition-ui sm:min-h-34 sm:flex-col sm:items-start sm:justify-between sm:p-4",
                on
                  ? cn(chosen[option], "text-white shadow-lg")
                  : "border-ink-200 bg-surface text-ink-900 hover:border-brand-400 hover:shadow-md"
              )}
            >
              <input
                type="radio"
                name="plan"
                value={option}
                checked={on}
                onChange={() => onChange(option)}
                // Drawn as nothing but as large as the card, so the site's own focus ring goes round the card.
                className="absolute -inset-px cursor-pointer appearance-none rounded-xl focus-visible:rounded-xl"
              />
              <CardChip plan={option} on={on} />
              <span className="min-w-0 flex-1 sm:flex-none">
                <span className="block text-base leading-snug font-semibold">{t.plans[option].name}</span>
                <span className={cn("block text-sm", on ? "text-brand-100" : "text-ink-600")}>{prices[option]}</span>
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border transition-ui sm:absolute sm:top-4 sm:right-4",
                  on ? "border-white bg-white text-brand-900" : "border-ink-300 text-transparent"
                )}
              >
                <Check className="size-4" strokeWidth={3} />
              </span>
            </label>
          );
        })}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-700" aria-live="polite">
        {t.plans[plan].points.map((point) => (
          <li key={point} className="inline-flex items-center gap-1.5">
            <Check className="size-4 shrink-0 text-success" aria-hidden="true" />
            {point}
          </li>
        ))}
        {plan === "free" && (
          <li className="inline-flex items-center gap-1.5 text-ink-500">
            <Minus className="size-4 shrink-0" aria-hidden="true" />
            {t.plans.free.without}
          </li>
        )}
      </ul>
    </fieldset>
  );
}
