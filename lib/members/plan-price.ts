import { formatTaka, membershipCopy } from "@/lib/i18n/membership";
import { membershipCompare } from "@/lib/i18n/membership-compare";
import type { Locale } from "@/lib/i18n/config";
import type { MemberPlan, MembershipSettings } from "@/lib/types/members";

/** What each membership costs, as /membership and its plan pages show it: the figure, then a line under it. */
export function planPrices(settings: MembershipSettings, lang: Locale): Record<MemberPlan, { main: string; note: string }> {
  const { plans } = membershipCopy[lang];
  const t = membershipCompare[lang];
  const taka = (n: number) => formatTaka(n, lang);
  return {
    free: { main: plans.free.price, note: t.freeNote },
    general: {
      main: plans.monthly(taka(settings.monthly_fee)),
      note: `${plans.yearly(taka(settings.yearly_fee))} · ${plans.admission(taka(settings.admission_fee))}`,
    },
    lifetime: { main: plans.lifetime.price, note: t.lifetimeNote },
  };
}
