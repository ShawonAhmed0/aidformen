import Link from "next/link";
import { ExternalLink, FileText, IdCard } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { AdminLocale } from "@/lib/i18n/admin";
import { formatTaka } from "@/lib/i18n/membership";
import { hasIdCard, paymentMethodLabels, planLabels, type MemberRow, type PaymentRow } from "@/lib/types/members";
import { PaymentReviewActions } from "./PaymentReviewActions";

const copy = {
  bn: {
    months: (n: string) => `${n} মাস`,
    year: "১ বছর",
    admission: "ভর্তি ফি সহ",
    expected: "টাকার পরিমাণ",
    donation: "অনুদান (সদস্যের লেখা)",
    method: "মাধ্যম",
    from: "যে নম্বর থেকে",
    trx: "TrxID",
    submitted: "জমা",
    screenshot: "স্ক্রিনশট খুলুন",
    noScreenshot: "স্ক্রিনশট নেই",
    idCard: "পরিচয়পত্র দেখুন",
    status: { pending: "যাচাই বাকি", approved: "গৃহীত", rejected: "ফেরত" },
    reason: "কারণ",
    checkHint: "স্ক্রিনশটে টাকার পরিমাণ, প্রাপক ও TrxID মিলিয়ে দেখুন।",
    checkHintNoScreenshot: "নিবন্ধনের সময় দেওয়া পেমেন্ট: অ্যাকাউন্টের লেনদেনে এই TrxID ও টাকার পরিমাণ মিলিয়ে দেখুন।",
  },
  en: {
    months: (n: string) => `${n} ${n === "1" ? "month" : "months"}`,
    year: "1 year",
    admission: "incl. admission fee",
    expected: "Amount",
    donation: "Donation (as stated)",
    method: "Method",
    from: "Paid from",
    trx: "TrxID",
    submitted: "Submitted",
    screenshot: "Open screenshot",
    noScreenshot: "No screenshot",
    idCard: "View ID card",
    status: { pending: "To check", approved: "Accepted", rejected: "Returned" },
    reason: "Reason",
    checkHint: "Match the amount, recipient and TrxID in the screenshot.",
    checkHintNoScreenshot: "Paid while registering: find this TrxID and amount in the account's transactions.",
  },
};

/** One payment as an admin checks it: what was claimed beside the proof. */
export function PaymentCard({
  payment,
  member,
  locale,
}: {
  payment: PaymentRow & { screenshotUrl: string | null };
  member?: Pick<MemberRow, "id" | "full_name" | "phone" | "member_code" | "plan" | "expires_at"> | null;
  locale: AdminLocale;
}) {
  const t = copy[locale];
  const number = (n: number) => n.toLocaleString(locale === "bn" ? "bn-BD" : "en-GB");
  const when = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(new Date(payment.created_at));
  const isPdf = payment.screenshot_path?.endsWith(".pdf");

  return (
    <article className="flex flex-col gap-4 rounded-xl border border-ink-200 bg-surface p-4 shadow-xs sm:flex-row sm:p-5">
      <div className="shrink-0">
        {payment.screenshotUrl ? (
          <a
            href={payment.screenshotUrl}
            target="_blank"
            rel="noreferrer"
            className="group block w-full overflow-hidden rounded-lg border border-ink-200 bg-surface-sunken sm:w-40"
          >
            {isPdf ? (
              <span className="flex h-40 flex-col items-center justify-center gap-2 text-sm text-ink-600">
                <FileText className="size-8" aria-hidden="true" />
                PDF
              </span>
            ) : (
              // A signed, expiring link to a private object: not for next/image.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={payment.screenshotUrl} alt={t.screenshot} className="h-56 w-full object-contain sm:h-40" />
            )}
            <span className="flex items-center justify-center gap-1 border-t border-ink-200 py-1.5 text-xs font-medium text-brand-700 group-hover:underline">
              {t.screenshot}
              <ExternalLink className="size-3" aria-hidden="true" />
            </span>
          </a>
        ) : (
          <span className="flex h-40 w-full items-center justify-center rounded-lg bg-surface-sunken text-sm text-ink-500 sm:w-40">
            {t.noScreenshot}
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            {member && (
              <Link href={`/admin/members/${member.id}`} className="font-semibold text-ink-900 hover:text-brand-800 hover:underline">
                {member.full_name}
              </Link>
            )}
            <p className="text-sm text-ink-500">
              {member?.member_code && <span className="tabular-nums">{member.member_code} · </span>}
              {member?.phone}
            </p>
          </div>
          <Badge
            tone={payment.status === "approved" ? "success" : payment.status === "rejected" ? "danger" : "warning"}
            size="sm"
          >
            {t.status[payment.status]}
          </Badge>
        </div>

        <div className="rounded-lg bg-brand-50 px-3 py-2">
          <span className="block text-xs text-brand-800">
            {planLabels[payment.plan][locale]}
            {payment.months &&
              ` · ${payment.months === 12 ? t.year : t.months(number(payment.months))}`}
            {payment.admission && ` · ${t.admission}`}
          </span>
          <span className="block font-display text-xl text-brand-900">
            {formatTaka(payment.amount, locale)}{" "}
            <span className="text-xs font-normal text-brand-800">
              {payment.plan === "lifetime" ? t.donation : t.expected}
            </span>
          </span>
        </div>

        <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          <div>
            <dt className="inline text-ink-500">{t.method}: </dt>
            <dd className="inline text-ink-900">{paymentMethodLabels[payment.method][locale]}</dd>
          </div>
          <div>
            <dt className="inline text-ink-500">{t.trx}: </dt>
            <dd className="inline font-mono font-semibold text-ink-900">{payment.trx_id}</dd>
          </div>
          {payment.paid_from && (
            <div>
              <dt className="inline text-ink-500">{t.from}: </dt>
              <dd className="inline tabular-nums text-ink-900">{payment.paid_from}</dd>
            </div>
          )}
          <div>
            <dt className="inline text-ink-500">{t.submitted}: </dt>
            <dd className="inline text-ink-900">{when}</dd>
          </div>
        </dl>

        {payment.status === "approved" && member && hasIdCard(member) && (
          <Link
            href={`/admin/members/${member.id}#card`}
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-ink-200 px-3.5 text-sm font-medium text-brand-700 transition-ui hover:border-brand-300 hover:text-brand-800"
          >
            <IdCard className="size-4" aria-hidden="true" />
            {t.idCard}
          </Link>
        )}

        {payment.status === "rejected" && payment.reject_reason && (
          <p className="text-sm text-danger">
            {t.reason}: {payment.reject_reason}
          </p>
        )}

        {payment.status === "pending" && (
          <>
            <p className="text-xs text-ink-500">{payment.screenshot_path ? t.checkHint : t.checkHintNoScreenshot}</p>
            <PaymentReviewActions paymentId={payment.id} />
          </>
        )}
      </div>
    </article>
  );
}
