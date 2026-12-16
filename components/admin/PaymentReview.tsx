import Link from "next/link";
import { ArrowDown, ExternalLink, FileText, Mail, Phone, UserRound } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { PaymentWithMember } from "@/lib/content/members";
import type { AdminLocale } from "@/lib/i18n/admin";
import { formatTaka, membershipCopy } from "@/lib/i18n/membership";
import type { CardData } from "@/lib/members/id-card";
import {
  districtLabel,
  idDocumentLabels,
  paymentMethodLabels,
  planLabels,
  professionLabel,
  roleLabel,
} from "@/lib/types/members";
import { MemberCardPreview } from "./MemberCardPreview";
import { PaymentReviewActions } from "./PaymentReviewActions";

const copy = {
  bn: {
    application: (i: string, n: string) => `আবেদন ${i} / ${n}`,
    submitted: "জমা",
    profile: "পূর্ণ প্রোফাইল",
    roles: "যেভাবে যুক্ত হতে চান",
    idProof: "পরিচয়ের প্রমাণ",
    idProofNone: "দেওয়া হয়নি (ঐচ্ছিক)",
    open: "খুলুন",
    payment: "পেমেন্ট",
    months: (n: string) => `${n} মাস`,
    year: "১ বছর",
    admission: "ভর্তি ফি সহ",
    donation: "অনুদান (সদস্যের লেখা)",
    method: "মাধ্যম",
    from: "যে নম্বর থেকে",
    screenshot: "স্ক্রিনশট খুলুন",
    noScreenshot: "নিবন্ধনের সময় পরিশোধ, স্ক্রিনশট নেই",
    checkHint: "স্ক্রিনশটে টাকার পরিমাণ, প্রাপক ও TrxID মিলিয়ে দেখুন।",
    checkHintNoScreenshot: "অ্যাকাউন্টের লেনদেনে এই TrxID ও টাকার পরিমাণ মিলিয়ে দেখুন।",
    cardTitle: "পরিচয়পত্রের প্রিভিউ",
    cardHint: "অনুমোদনের পর সদস্য যে কার্ড পাবেন। সদস্য নম্বর ও মেয়াদ অনুমোদনের সময় বসবে।",
    next: "পরের আবেদন",
    pending: "যাচাই বাকি",
  },
  en: {
    application: (i: string, n: string) => `Application ${i} of ${n}`,
    submitted: "Submitted",
    profile: "Full profile",
    roles: "Involvement",
    idProof: "Proof of identity",
    idProofNone: "Not given (optional)",
    open: "Open",
    payment: "Payment",
    months: (n: string) => `${n} ${n === "1" ? "month" : "months"}`,
    year: "1 year",
    admission: "incl. admission fee",
    donation: "Donation (as stated)",
    method: "Method",
    from: "Paid from",
    screenshot: "Open screenshot",
    noScreenshot: "Paid while registering, no screenshot",
    checkHint: "Match the amount, recipient and TrxID in the screenshot.",
    checkHintNoScreenshot: "Find this TrxID and amount in the account's transactions.",
    cardTitle: "ID card preview",
    cardHint: "The card the member gets once approved. The member ID and validity are set on approval.",
    next: "Next application",
    pending: "To check",
  },
};

const dhakaYear = () => new Intl.DateTimeFormat("en", { timeZone: "Asia/Dhaka", year: "numeric" }).format(new Date());

/** The card the approval would issue, with blanks where the approval fills in. */
function previewCard(payment: PaymentWithMember, locale: AdminLocale): CardData {
  const m = payment.member!;
  const t = membershipCopy[locale].card;
  const other = locale === "bn" ? "en" : "bn";
  const lifetime = payment.plan === "lifetime";
  return {
    locale,
    lifetime,
    name: locale === "en" ? m.full_name_en || m.full_name : m.full_name,
    otherName: (locale === "en" ? (m.full_name_en ? m.full_name : null) : m.full_name_en) || null,
    designation: (locale === "en" ? m.designation_en || m.designation : m.designation) || null,
    // A renewal keeps its number; a first approval takes the next one.
    memberCode: m.member_code ?? `AFM-${dhakaYear()}-•••••`,
    district: districtLabel(m.district, locale),
    bloodGroup: m.blood_group,
    validUntil: lifetime ? null : "—",
    photoUrl: m.photo_url,
    logoUrl: "/logo (1).png",
    // Only the front is shown, and the QR is on the back.
    verifyUrl: `/${locale}`,
    text: {
      org: t.org,
      orgOther: membershipCopy[other].card.org,
      kind: lifetime ? t.kind.lifetime : t.kind.general,
      memberId: t.memberId,
      designation: t.designation,
      district: t.district,
      blood: t.blood,
      validUntil: t.validUntil,
      lifetimeValid: t.lifetimeValid,
      scan: t.scan,
      backNote: t.backNote,
    },
  };
}

/**
 * One pending payment laid out for a decision: who is applying, the proof
 * beside the claim, and the card an approval would issue.
 */
export function PaymentReview({
  payment,
  locale,
  index,
  total,
  nextId,
}: {
  payment: PaymentWithMember;
  locale: AdminLocale;
  index: number;
  total: number;
  nextId: string | null;
}) {
  const t = copy[locale];
  const card = membershipCopy[locale].card;
  const m = payment.member;
  const number = (n: number) => n.toLocaleString(locale === "bn" ? "bn-BD" : "en-GB");
  const when = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(new Date(payment.created_at));
  const profession = m ? professionLabel(m.profession, locale, m.profession_other) : null;
  const district = m ? districtLabel(m.district, locale) : null;
  const screenshotIsPdf = payment.screenshot_path?.endsWith(".pdf");
  const documentIsPdf = m?.id_document_path?.endsWith(".pdf");

  return (
    <article
      id={`payment-${payment.id}`}
      aria-labelledby={`payment-${payment.id}-name`}
      className="scroll-mt-24 overflow-hidden rounded-xl border border-ink-200 bg-surface shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-ink-200 bg-surface-sunken px-4 py-2.5 sm:px-5">
        <p className="text-sm font-medium text-ink-700">
          {t.application(number(index + 1), number(total))}
          <span className="font-normal text-ink-500">
            {" · "}
            {t.submitted} {when}
          </span>
        </p>
        <Badge tone="warning" size="sm">
          {t.pending}
        </Badge>
      </div>

      <div className="grid gap-6 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="min-w-0 space-y-5">
          <div className="flex items-start gap-4">
            <span className="relative size-20 shrink-0 overflow-hidden rounded-full bg-surface-sunken ring-2 ring-brand-100">
              {m?.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.photo_url} alt="" className="size-full object-cover" />
              ) : (
                <UserRound className="absolute inset-0 m-auto size-8 text-ink-300" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 space-y-1">
              <h2 id={`payment-${payment.id}-name`} className="font-sans text-lg font-semibold text-ink-900">
                {m?.full_name ?? "—"}
              </h2>
              {m?.full_name_en && <p className="text-sm text-ink-600">{m.full_name_en}</p>}
              {(district || profession) && (
                <p className="text-sm text-ink-700">{[district, profession].filter(Boolean).join(" · ")}</p>
              )}
              {m && (
                <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <a href={`tel:${m.phone}`} className="inline-flex items-center gap-1.5 tabular-nums text-brand-700 hover:underline">
                    <Phone className="size-3.5" aria-hidden="true" />
                    {m.phone}
                  </a>
                  {m.email && (
                    <a href={`mailto:${m.email}`} className="inline-flex min-w-0 items-center gap-1.5 text-brand-700 hover:underline">
                      <Mail className="size-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{m.email}</span>
                    </a>
                  )}
                </p>
              )}
              {m && (m.interests ?? []).length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="sr-only">{t.roles}:</span>
                  {(m.interests ?? []).map((id) => (
                    <Badge key={id} tone="neutral" size="sm">
                      {roleLabel(id, locale)}
                    </Badge>
                  ))}
                </div>
              )}
              {m && (
                <Link
                  href={`/admin/members/${m.id}`}
                  className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-700 hover:underline"
                >
                  {t.profile}
                </Link>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <section className="rounded-lg border border-ink-200 p-3">
              <h3 className="font-sans text-sm font-semibold text-ink-900">{t.idProof}</h3>
              {payment.idDocumentUrl ? (
                <a
                  href={payment.idDocumentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group mt-2 block overflow-hidden rounded-md border border-ink-200 bg-surface-sunken"
                >
                  {documentIsPdf ? (
                    <span className="flex h-32 flex-col items-center justify-center gap-1 text-sm text-ink-600">
                      <FileText className="size-7" aria-hidden="true" />
                      PDF
                    </span>
                  ) : (
                    // A signed, expiring link to a private object: not for next/image.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={payment.idDocumentUrl} alt="" className="h-32 w-full object-contain" />
                  )}
                  <span className="flex min-h-9 items-center justify-center gap-1 border-t border-ink-200 text-xs font-medium text-brand-700 group-hover:underline">
                    {m?.id_document_type ? idDocumentLabels[m.id_document_type][locale] : t.idProof}
                    {" · "}
                    {t.open}
                    <ExternalLink className="size-3" aria-hidden="true" />
                  </span>
                </a>
              ) : (
                <p className="mt-2 flex h-32 items-center justify-center rounded-md bg-surface-sunken px-3 text-center text-sm text-ink-500">
                  {t.idProofNone}
                </p>
              )}
            </section>

            <section className="rounded-lg border border-ink-200 p-3">
              <h3 className="font-sans text-sm font-semibold text-ink-900">{t.payment}</h3>
              <div className="mt-2 rounded-md bg-brand-50 px-3 py-2">
                <span className="block text-xs text-brand-800">
                  {planLabels[payment.plan][locale]}
                  {payment.months && ` · ${payment.months === 12 ? t.year : t.months(number(payment.months))}`}
                  {payment.admission && ` · ${t.admission}`}
                </span>
                <span className="block font-display text-2xl text-brand-900">{formatTaka(payment.amount, locale)}</span>
                {payment.plan === "lifetime" && <span className="block text-xs text-brand-800">{t.donation}</span>}
              </div>
              <dl className="mt-2 space-y-0.5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">TrxID</dt>
                  <dd className="font-mono font-semibold text-ink-900">{payment.trx_id}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-500">{t.method}</dt>
                  <dd className="text-end text-ink-900">{paymentMethodLabels[payment.method][locale]}</dd>
                </div>
                {payment.paid_from && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-500">{t.from}</dt>
                    <dd className="tabular-nums text-ink-900">{payment.paid_from}</dd>
                  </div>
                )}
              </dl>
              {payment.screenshotUrl ? (
                <a
                  href={payment.screenshotUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
                >
                  {screenshotIsPdf && <FileText className="size-4" aria-hidden="true" />}
                  {t.screenshot}
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              ) : (
                <p className="mt-2 text-xs text-ink-500">{t.noScreenshot}</p>
              )}
            </section>
          </div>

          <div className="space-y-3 border-t border-ink-100 pt-4">
            <p className="text-xs text-ink-500">{payment.screenshot_path ? t.checkHint : t.checkHintNoScreenshot}</p>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <PaymentReviewActions paymentId={payment.id} />
              {nextId && (
                <a
                  href={`#payment-${nextId}`}
                  className="inline-flex h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-ink-700 transition-ui hover:bg-ink-100"
                >
                  {t.next}
                  <ArrowDown className="size-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>

        {m && (
          <section aria-labelledby={`payment-${payment.id}-card`} className="space-y-2 lg:border-s lg:border-ink-100 lg:ps-6">
            <h3 id={`payment-${payment.id}-card`} className="font-sans text-sm font-semibold text-ink-900">
              {t.cardTitle}
            </h3>
            <MemberCardPreview
              data={previewCard(payment, locale)}
              alt={card.alt(m.full_name)}
              preparing={card.preparing}
              failed={card.failed}
            />
            <p className="text-xs text-ink-500">{t.cardHint}</p>
          </section>
        )}
      </div>
    </article>
  );
}
