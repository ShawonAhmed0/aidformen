import Link from "next/link";

import { PaymentCard } from "@/components/admin/PaymentCard";
import { PaymentReview } from "@/components/admin/PaymentReview";
import { getPaymentQueue } from "@/lib/content/members";
import { getAdminLocale } from "@/lib/i18n/admin-server";
import { paymentStatuses, type PaymentStatus } from "@/lib/types/members";
import { cn } from "@/lib/utils";

const copy = {
  bn: {
    title: "পেমেন্ট যাচাই",
    intro: "সদস্যদের জমা দেওয়া বাংলা QR পেমেন্ট। স্ক্রিনশট মিলিয়ে গ্রহণ করলে সদস্যপদ ও সদস্য নম্বর সক্রিয় হয়।",
    tabs: { pending: "যাচাই বাকি", approved: "গৃহীত", rejected: "ফেরত" },
    empty: { pending: "যাচাইয়ের অপেক্ষায় কোনো পেমেন্ট নেই।", approved: "এখনো কোনো পেমেন্ট গৃহীত হয়নি।", rejected: "কোনো পেমেন্ট ফেরত দেওয়া হয়নি।" },
    failed: "পেমেন্টগুলো পড়া যায়নি।",
  },
  en: {
    title: "Payment checks",
    intro: "Bangla QR payments sent by members. Accepting one after matching the screenshot activates the membership and member ID.",
    tabs: { pending: "To check", approved: "Accepted", rejected: "Returned" },
    empty: { pending: "No payments are waiting.", approved: "No payments accepted yet.", rejected: "No payments returned." },
    failed: "Could not read the payments.",
  },
};

export default async function AdminMemberPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ status: requested }, locale] = await Promise.all([searchParams, getAdminLocale()]);
  const t = copy[locale];
  const status: PaymentStatus = (paymentStatuses as readonly string[]).includes(requested ?? "")
    ? (requested as PaymentStatus)
    : "pending";
  const result = await getPaymentQueue(status);

  return (
    // The queue is laid out wide, beside the card preview; the history stays a narrow list.
    <div className={cn("mx-auto space-y-6", status === "pending" ? "max-w-6xl" : "max-w-4xl")}>
      <div>
        <h1 className="text-2xl tracking-tight text-ink-900">{t.title}</h1>
        <p className="mt-1.5 text-sm text-ink-500">{t.intro}</p>
      </div>

      <nav className="flex flex-wrap gap-2" aria-label={t.title}>
        {paymentStatuses.map((s) => (
          <Link
            key={s}
            href={s === "pending" ? "/admin/members/payments" : `/admin/members/payments?status=${s}`}
            aria-current={s === status ? "page" : undefined}
            className={cn(
              "inline-flex h-11 items-center rounded-full px-4 text-sm font-medium transition-ui",
              s === status ? "bg-brand-800 text-white" : "bg-surface-sunken text-ink-700 hover:bg-brand-50 hover:text-brand-800"
            )}
          >
            {t.tabs[s]}
          </Link>
        ))}
      </nav>

      {!result.ok ? (
        <p className="rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{t.failed}</p>
      ) : result.payments.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink-300 bg-surface px-4 py-10 text-center text-sm text-ink-500">
          {t.empty[status]}
        </p>
      ) : status === "pending" ? (
        <div className="space-y-6">
          {result.payments.map((payment, i, all) => (
            <PaymentReview
              key={payment.id}
              payment={payment}
              locale={locale}
              index={i}
              total={all.length}
              nextId={all[i + 1]?.id ?? null}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {result.payments.map((payment) => (
            <PaymentCard key={payment.id} payment={payment} member={payment.member} locale={locale} />
          ))}
        </div>
      )}
    </div>
  );
}
