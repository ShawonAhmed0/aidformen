import { formatDhakaDate, formatTaka, membershipCopy } from "@/lib/i18n/membership";
import { SITE_ORIGIN } from "@/lib/site";
import { paymentMethodLabels, planLabels, type MemberRow, type PaymentRow } from "@/lib/types/members";
import type { ReceiptData } from "./receipt";

const tones = { pending: "warning", approved: "success", rejected: "danger" } as const;

/** Printed on the receipt and in its file name. */
export const receiptNumber = (paymentId: string) => paymentId.slice(0, 8).toUpperCase();

/** What a payment's receipt says. The member's receipt page and the admin's ledger draw this same slip. */
export function receiptData(
  member: Pick<MemberRow, "full_name" | "full_name_en" | "phone">,
  payment: PaymentRow,
  locale: "bn" | "en"
): ReceiptData {
  const copy = membershipCopy[locale];
  const t = copy.receipt;
  return {
    locale,
    logoUrl: "/logo (1).png",
    org: copy.card.org,
    orgOther: copy.card.orgOther,
    title: t.title,
    status: { tone: tones[payment.status], text: copy.account.status[payment.status] },
    rows: [
      { label: t.number, value: receiptNumber(payment.id), mono: true },
      { label: t.date, value: formatDhakaDate(payment.created_at, locale) },
      { label: t.name, value: locale === "en" ? member.full_name_en || member.full_name : member.full_name },
      { label: t.phone, value: member.phone },
      { label: copy.account.plan, value: planLabels[payment.plan][locale] },
      {
        label: copy.pay.months,
        value:
          payment.months === null
            ? copy.card.lifetimeValid
            : payment.months === 12
              ? copy.pay.yearOption
              : copy.pay.monthOption(payment.months.toLocaleString(locale === "bn" ? "bn-BD" : "en-IN")),
      },
      { label: t.method, value: paymentMethodLabels[payment.method][locale] },
      { label: "TrxID", value: payment.trx_id, mono: true },
      ...(payment.paid_from ? [{ label: t.from, value: payment.paid_from }] : []),
    ],
    total: {
      label: t.total,
      value: formatTaka(payment.amount, locale),
      // The fee of the day isn't kept with the payment, so it isn't quoted.
      note: payment.admission ? t.withAdmission : null,
    },
    footnote: {
      pending: t.footPending,
      approved: t.footApproved(formatDhakaDate(payment.reviewed_at ?? payment.created_at, locale)),
      rejected: t.footRejected,
    }[payment.status],
    site: new URL(SITE_ORIGIN).host,
  };
}
