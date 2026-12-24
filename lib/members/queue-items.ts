import type { PaymentWithMember } from "@/lib/content/members";
import type { AdminLocale } from "@/lib/i18n/admin";
import {
  formatDhakaDate,
  formatTaka,
  membershipCopy,
} from "@/lib/i18n/membership";
import {
  districtLabel,
  idDocumentLabels,
  paymentMethodLabels,
  planLabels,
  professionLabel,
  roleLabel,
  type PaidPlan,
} from "@/lib/types/members";
import { cardFrontData } from "./card-front";
import type { CardData } from "./id-card";

/**
 * One waiting application as the admin queue shows it: every label already in
 * the admin's language, so the table and the approval dialog (client
 * components) only lay it out. Built on the server once per request, which
 * also keeps each card's data the same object between renders: the preview
 * redraws its canvas whenever that object changes.
 */
export type QueueItem = {
  /** The payment's id: what approve and return act on. */
  id: string;
  memberId: string | null;
  name: string;
  nameEn: string | null;
  photoUrl: string | null;
  /** Set for a renewal; a first approval hands out the next one. */
  memberCode: string | null;
  district: string | null;
  profession: string | null;
  roles: string[];
  phone: string | null;
  email: string | null;
  bloodGroup: string | null;
  remarks: string | null;
  registered: string | null;
  plan: PaidPlan;
  planLabel: string;
  months: number | null;
  admission: boolean;
  amount: string;
  method: string;
  trxId: string;
  paidFrom: string | null;
  submitted: string;
  /** Whole days in the queue. */
  waitingDays: number;
  hasReceipt: boolean;
  receiptUrl: string | null;
  receiptIsPdf: boolean;
  hasIdProof: boolean;
  idProofUrl: string | null;
  idProofIsPdf: boolean;
  /** "National ID (NID)", or null when the member never said which. */
  idProofLabel: string | null;
  /** Where a general membership would run to if approved today. */
  activeUntil: string | null;
  card: CardData | null;
  cardAlt: string;
  cardPreparing: string;
  cardFailed: string;
};

const DAY = 86_400_000;

/** Mirrors approve_member_payment: an early renewal adds to the time left, a late one starts today. */
function activeUntil(expiresAt: string | null, months: number, now: number) {
  const from = new Date(
    Math.max(expiresAt ? new Date(expiresAt).getTime() : now, now),
  );
  from.setUTCMonth(from.getUTCMonth() + months);
  return from.toISOString();
}

export function buildQueueItems(
  payments: PaymentWithMember[],
  locale: AdminLocale,
  now: number = Date.now(),
): QueueItem[] {
  const card = membershipCopy[locale].card;
  const when = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  });
  return payments.map((payment) => {
    const m = payment.member;
    const lifetime = payment.plan === "lifetime";
    return {
      id: payment.id,
      memberId: m?.id ?? null,
      name: m?.full_name ?? "—",
      nameEn: m?.full_name_en || null,
      photoUrl: m?.photo_url ?? null,
      memberCode: m?.member_code ?? null,
      district: m ? districtLabel(m.district, locale) : null,
      profession: m
        ? professionLabel(m.profession, locale, m.profession_other)
        : null,
      roles: (m?.interests ?? []).map((id) => roleLabel(id, locale)),
      phone: m?.phone ?? null,
      email: m?.email ?? null,
      bloodGroup: m?.blood_group ?? null,
      remarks: m?.remarks?.trim() || null,
      registered: m?.created_at ? formatDhakaDate(m.created_at, locale) : null,
      plan: payment.plan,
      planLabel: planLabels[payment.plan][locale],
      months: payment.months,
      admission: payment.admission,
      amount: formatTaka(payment.amount, locale),
      method: paymentMethodLabels[payment.method][locale],
      trxId: payment.trx_id,
      paidFrom: payment.paid_from,
      submitted: when.format(new Date(payment.created_at)),
      waitingDays: Math.max(
        0,
        Math.floor((now - new Date(payment.created_at).getTime()) / DAY),
      ),
      hasReceipt: Boolean(payment.screenshot_path),
      receiptUrl: payment.screenshotUrl,
      receiptIsPdf: Boolean(
        payment.screenshot_path?.toLowerCase().endsWith(".pdf"),
      ),
      hasIdProof: Boolean(m?.id_document_path),
      idProofUrl: payment.idDocumentUrl,
      idProofIsPdf: Boolean(
        m?.id_document_path?.toLowerCase().endsWith(".pdf"),
      ),
      idProofLabel: m?.id_document_type
        ? idDocumentLabels[m.id_document_type][locale]
        : null,
      activeUntil:
        !lifetime && m && m.plan !== "lifetime" && payment.months
          ? formatDhakaDate(
              activeUntil(m.expires_at, payment.months, now),
              locale,
            )
          : null,
      card: m ? cardFrontData(m, { locale, lifetime }) : null,
      cardAlt: card.alt(m?.full_name ?? ""),
      cardPreparing: card.preparing,
      cardFailed: card.failed,
    };
  });
}
