import Link from "next/link";
import { CheckCircle2, CircleX, Clock, IdCard } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { formatCardDate, membershipCopy } from "@/lib/i18n/membership";
import { cardFrontData } from "@/lib/members/card-front";
import { receiptData, receiptNumber } from "@/lib/members/receipt-data";
import { hasIdCard, type MemberRow, type PaymentRow } from "@/lib/types/members";
import { cn } from "@/lib/utils";
import { MemberCardPreview } from "./MemberCardPreview";
import { ReceiptView } from "./ReceiptView";

const looks = {
  pending: { icon: Clock, className: "text-warning" },
  approved: { icon: CheckCircle2, className: "text-success" },
  rejected: { icon: CircleX, className: "text-danger" },
} as const;

/**
 * Where an application or a payment ends: its receipt, and the member's card.
 * Until an admin has approved it the card carries a stamp and no number.
 */
export function PaymentOutcome({
  locale,
  member,
  payment,
}: {
  locale: "bn" | "en";
  member: MemberRow;
  payment: PaymentRow;
}) {
  const copy = membershipCopy[locale];
  const t = copy.receipt;
  const look = looks[payment.status];
  const Icon = look.icon;
  const number = receiptNumber(payment.id);

  const receipt = receiptData(member, payment, locale);

  const real = hasIdCard(member);
  const card = real
    ? cardFrontData(member, {
        locale,
        lifetime: member.plan === "lifetime",
        validUntil: member.expires_at ? formatCardDate(member.expires_at, locale) : undefined,
      })
    : payment.status === "pending"
      ? cardFrontData(member, { locale, lifetime: payment.plan === "lifetime", stamp: t.stamp })
      : null;

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3">
        <Icon className={cn("mt-1 size-7 shrink-0", look.className)} aria-hidden="true" />
        <div className="min-w-0">
          <h1 className="text-2xl text-brand-900 sm:text-3xl">{t[`${payment.status}Title`]}</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-700">{t[`${payment.status}Body`]}</p>
          {payment.status === "rejected" && payment.reject_reason && (
            <p className="mt-1 text-sm text-danger">{copy.account.rejectedReason(payment.reject_reason)}</p>
          )}
        </div>
      </div>

      <div className={cn("grid gap-6 lg:items-start lg:gap-10", card ? "lg:grid-cols-[25rem_minmax(0,1fr)]" : "max-w-100")}>
        <ReceiptView
          data={receipt}
          fileName={`aidformen-receipt-${number}`}
          labels={{
            preparing: t.preparing,
            failed: t.failed,
            downloadPdf: t.savePdf,
            downloadPng: t.saveImage,
          }}
        />

        {card && (
          <section aria-labelledby="receipt-card" className="space-y-3">
            <h2 id="receipt-card" className="text-lg text-ink-900">
              {t.cardTitle}
            </h2>
            <MemberCardPreview
              data={card}
              alt={real ? copy.card.alt(card.name) : `${copy.card.alt(card.name)} (${t.stamp})`}
              preparing={copy.card.preparing}
              failed={copy.card.failed}
            />
            {real ? (
              <Link href={`/${locale}/account/card`} className={buttonVariants()}>
                <IdCard aria-hidden="true" />
                {t.openCard}
              </Link>
            ) : (
              <p className="text-sm text-ink-600">{t.cardPending}</p>
            )}
          </section>
        )}
      </div>

      <Link href={`/${locale}/account`} className={buttonVariants({ variant: "outline" })}>
        {t.account}
      </Link>
    </div>
  );
}
