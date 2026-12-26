import Link from "next/link";

import { membershipCopy } from "@/lib/i18n/membership";
import type { MemberPlan } from "@/lib/types/members";
import { cn } from "@/lib/utils";

/** The card that comes with the plan, in miniature: a digital pass, the navy card, the gold one. */
function CardChip({ plan }: { plan: MemberPlan }) {
  const look: Record<MemberPlan, { card: string; band: string; photo: string; line: string }> = {
    free: {
      card: "border-brand-200 bg-white",
      band: "border-b border-brand-100 bg-white",
      photo: "bg-brand-200",
      line: "bg-ink-300",
    },
    general: {
      card: "border-brand-800 bg-linear-to-br from-brand-700 to-brand-950",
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
    <span aria-hidden="true" className={cn("relative h-10 w-15 shrink-0 overflow-hidden rounded-md border shadow-sm", c.card)}>
      <span className={cn("absolute inset-x-0 top-0 h-2.5", c.band)} />
      <span className={cn("absolute top-4 left-1.5 h-4 w-3.5 rounded-[2px]", c.photo)} />
      <span className={cn("absolute top-4.5 left-6.5 h-0.5 w-5 rounded-full", c.line)} />
      <span className={cn("absolute top-6.5 left-6.5 h-0.5 w-3 rounded-full", c.line)} />
      {/* The QR: the primary member's pass has none. */}
      {plan !== "free" && <span className="absolute right-1.5 bottom-1.5 size-3 rounded-[1px] bg-white ring-1 ring-brand-950/20" />}
    </span>
  );
}

/**
 * The membership being applied for, as chosen on /membership/<plan>. Shown, not
 * asked: the client wants the choice made there (Dec 2026), so "Change" goes
 * back to that page.
 */
export function ChosenPlan({ locale, plan, price }: { locale: "bn" | "en"; plan: MemberPlan; price: string }) {
  const t = membershipCopy[locale];

  return (
    <div className="flex items-center gap-4">
      {/* The server reads the plan's rules (photo, proof of identity, blood group) from this. */}
      <input type="hidden" name="plan" value={plan} />
      <CardChip plan={plan} />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-ink-600">{t.join.plan}</p>
        <p className="font-display text-lg leading-snug font-semibold text-brand-900 sm:text-xl">{t.plans[plan].name}</p>
        <p className="text-sm text-ink-600">{price}</p>
      </div>
      <Link
        href={`/${locale}/membership/${plan}`}
        className="-me-2 inline-flex min-h-11 shrink-0 items-center px-2 text-sm font-semibold text-brand-700 hover:underline"
      >
        {t.joinLayout.changePlan}
      </Link>
    </div>
  );
}
