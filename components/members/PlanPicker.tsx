import { Check, Minus } from "lucide-react";

import { membershipCopy } from "@/lib/i18n/membership";
import { memberPlans, type MemberPlan } from "@/lib/types/members";
import { cn } from "@/lib/utils";

/** Filled in the colours of the card each plan comes with (lib/members/id-card.ts). */
const chosen: Record<MemberPlan, string> = {
  free: "border-brand-700 bg-brand-700",
  general: "border-brand-900 bg-brand-900",
  lifetime: "border-ochre-400 bg-brand-950",
};

/** The card that comes with the plan, in miniature. A free account has none. */
function CardChip({ plan, on }: { plan: MemberPlan; on: boolean }) {
  if (plan === "free") {
    return (
      <span
        aria-hidden="true"
        className={cn("h-8 w-12 shrink-0 rounded-md border border-dashed", on ? "border-white/60" : "border-ink-300")}
      />
    );
  }
  const lifetime = plan === "lifetime";
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex h-8 w-12 shrink-0 flex-col overflow-hidden rounded-md border bg-white",
        lifetime ? "border-ochre-400" : on ? "border-white/60" : "border-brand-800"
      )}
    >
      <span className={cn("h-2.5", lifetime ? "border-b border-ochre-400 bg-brand-950" : "bg-brand-800")} />
      <span className="flex flex-1 items-center gap-1 px-1">
        <span className="h-3.5 w-3 rounded-[2px] bg-brand-200" />
        <span className="flex-1 space-y-1">
          <span className="block h-0.5 rounded-full bg-ink-400" />
          <span className="block h-0.5 w-2/3 rounded-full bg-ink-300" />
        </span>
      </span>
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
