import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, FileDown, UserRound, X } from "lucide-react";

import { LiveRefresh } from "@/components/admin/LiveRefresh";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { CollectionPayment } from "@/lib/content/outreach";
import type { AdminLocale } from "@/lib/i18n/admin";
import { formatTaka } from "@/lib/i18n/membership";
import {
  buildCollectionDays,
  collectionQuery,
  methodTotals,
  WINDOW_DAYS,
  type CollectionFilters,
  type PaymentDayRow,
} from "@/lib/members/collections";
import { addDays, dhakaToday } from "@/lib/members/growth";
import {
  paymentMethodLabels,
  paymentMethods,
  planLabels,
  type PaymentStatus,
} from "@/lib/types/members";
import { cn } from "@/lib/utils";
import { CollectionChart, type CollectionColumn } from "./CollectionChart";
import { LedgerLink } from "./ledger/LedgerLink";
import { MemberStatCards, type MemberStat } from "./MemberStatCards";

const copy = {
  bn: {
    title: "দৈনিক জমা",
    intro: "কোন দিনে কত টাকা জমা পড়েছে, তার কতটা যাচাই হয়েছে আর কতটা বাকি। হিসাব ঢাকার সময়ে, সদস্য যেদিন পেমেন্ট পাঠিয়েছেন সেই দিন ধরে।",
    live: "পাতাটি প্রতি মিনিটে নিজে হালনাগাদ হয়।",
    csv: "এই তালিকা CSV",
    lastDay: "শেষ দিন",
    method: "মাধ্যম",
    anyMethod: "সব মাধ্যম",
    show: "দেখান",
    earlier: "আগের ৭ দিন",
    later: "পরের ৭ দিন",
    today: "আজ",
    received: (d: string) => `${d} জমা পড়েছে`,
    accepted: "যাচাই করে গৃহীত",
    waiting: "যাচাই বাকি",
    renewals: "নবায়ন বাকি (সদস্য)",
    payments: (n: string) => `${n}টি পেমেন্ট`,
    dayBefore: (pct: string) => `আগের দিনের চেয়ে ${pct}`,
    returned: (n: string, amount: string) => `ফেরত ${n}টি (${amount}) ধরা হয়নি`,
    allWaiting: (n: string) => `সব দিন মিলিয়ে ${n}টি বাকি`,
    allWaitingNone: "কোনো পেমেন্ট বাকি নেই",
    allWaitingFailed: "মোট বাকির সংখ্যা পড়া যায়নি",
    ending: (n: string) => `৩০ দিনে শেষ ${n}`,
    lapsed: (n: string) => `সম্প্রতি শেষ ${n}`,
    fees: (month: string, year: string) => `নবায়ন ফি মাসে ${month}, বছরে ${year}`,
    open: "খুলুন",
    chart: (from: string, to: string) => `${from} থেকে ${to}`,
    chartHint: "কলামে ক্লিক করলে শুধু সেই দিনের হিসাব দেখা যায়।",
    chartTotal: (amount: string) => `৭ দিনে মোট ${amount}`,
    chartEmpty: "এই ৭ দিনে কোনো পেমেন্ট আসেনি।",
    table: "সারণি দেখুন",
    day: "দিন",
    total: "মোট",
    byMethod: "মাধ্যম অনুযায়ী",
    byMethodHint: "গৃহীত ও যাচাই বাকি মিলিয়ে",
    list: "পেমেন্টের তালিকা",
    listHint: "নামে ক্লিক করলে সদস্যের পুরো হিসাব খোলে।",
    allDays: "৭ দিন একসাথে দেখুন",
    listLimit: (n: string) => `সবচেয়ে নতুন ${n}টি দেখানো হচ্ছে। বাকিগুলো CSV-তে আছে।`,
    listEmpty: "এখানে দেখানোর মতো পেমেন্ট নেই।",
    failed: "হিসাবগুলো পড়া যায়নি। ডেটাবেসে মাইগ্রেশন 0035 চালানো হয়েছে কি না দেখুন।",
    listFailed: "পেমেন্টের তালিকা পড়া যায়নি।",
    status: { pending: "যাচাই বাকি", approved: "গৃহীত", rejected: "ফেরত" },
    months: (n: string) => `${n} মাস`,
    year: "১ বছর",
    admission: "ভর্তি ফি সহ",
    removed: "সদস্য আর নেই",
    review: "যাচাই করুন",
  },
  en: {
    title: "Collections",
    intro: "What came in each day, how much of it has been checked and how much is waiting. Days are Dhaka days, counted by when the member sent the payment.",
    live: "This page updates itself every minute.",
    csv: "CSV of this list",
    lastDay: "Last day",
    method: "Method",
    anyMethod: "All methods",
    show: "Show",
    earlier: "Previous 7 days",
    later: "Next 7 days",
    today: "Today",
    received: (d: string) => `Received · ${d}`,
    accepted: "Checked and accepted",
    waiting: "To check",
    renewals: "Renewals due (members)",
    payments: (n: string) => `${n} ${n === "1" ? "payment" : "payments"}`,
    dayBefore: (pct: string) => `${pct} on the day before`,
    returned: (n: string, amount: string) => `${n} returned (${amount}) not counted`,
    allWaiting: (n: string) => `${n} waiting across all days`,
    allWaitingNone: "Nothing is waiting",
    allWaitingFailed: "The number waiting could not be read",
    ending: (n: string) => `${n} end within 30 days`,
    lapsed: (n: string) => `${n} lapsed recently`,
    fees: (month: string, year: string) => `Renewal costs ${month} a month or ${year} a year`,
    open: "Open",
    chart: (from: string, to: string) => `${from} to ${to}`,
    chartHint: "Click a column to see that day alone.",
    chartTotal: (amount: string) => `${amount} in 7 days`,
    chartEmpty: "No payments came in during these 7 days.",
    table: "Show as table",
    day: "Day",
    total: "Total",
    byMethod: "By method",
    byMethodHint: "Accepted and waiting together",
    list: "Payments",
    listHint: "Click a name to open the member's full record.",
    allDays: "Show all 7 days",
    listLimit: (n: string) => `Showing the newest ${n}. The CSV has the rest.`,
    listEmpty: "No payments to show here.",
    failed: "The figures could not be read. Check that migration 0035 has been run on the database.",
    listFailed: "The payments could not be read.",
    status: { pending: "To check", approved: "Accepted", rejected: "Returned" },
    months: (n: string) => `${n} ${n === "1" ? "month" : "months"}`,
    year: "1 year",
    admission: "with admission fee",
    removed: "Member no longer exists",
    review: "Check it",
  },
};

const statusTone: Record<PaymentStatus, "success" | "warning" | "danger"> = {
  approved: "success",
  pending: "warning",
  rejected: "danger",
};

const panelClass = "rounded-2xl border border-ink-200 bg-surface shadow-xs";
const fieldClass =
  "h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground outline-none transition-ui hover:border-ink-400 focus:border-brand-600";
const failedClass = "rounded-2xl bg-danger-soft px-5 py-4 text-sm text-danger";

export const collectionsHref = (filters: CollectionFilters, today: string, hash = "") => {
  const query = collectionQuery(filters, today);
  return `/admin/members/collections${query ? `?${query}` : ""}${hash}`;
};

/** The collections page as it is drawn. The page reads the data; each part says so when its own read failed. */
export function CollectionsDashboard({
  locale,
  filters,
  dayRows,
  payments,
  limit,
  waiting,
  renewals,
  fees,
}: {
  locale: AdminLocale;
  filters: CollectionFilters;
  dayRows: PaymentDayRow[] | null;
  payments: CollectionPayment[] | null;
  /** The most the list holds; a full list says there may be more. */
  limit: number;
  waiting: number | null;
  renewals: { ending: number; lapsed: number } | null;
  fees: { monthly_fee: number; yearly_fee: number };
}) {
  const t = copy[locale];
  const tag = locale === "bn" ? "bn-BD" : "en-GB";
  const number = (n: number) => n.toLocaleString(tag);
  const taka = (n: number) => formatTaka(n, locale);
  const today = dhakaToday();
  const dayFmt = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat(tag, { ...options, timeZone: "UTC" });
    return (day: string) => format.format(new Date(`${day}T00:00:00Z`));
  };
  const short = dayFmt({ day: "numeric", month: "short" });
  const long = dayFmt({ weekday: "long", day: "numeric", month: "long" });
  const column = dayFmt({ weekday: "short", day: "numeric" });
  const time = new Intl.DateTimeFormat(tag, { timeStyle: "short", timeZone: "Asia/Dhaka" });

  const days = dayRows ? buildCollectionDays(dayRows, filters.to, filters.method) : null;
  const focus = filters.day || filters.to;
  const focusName = focus === today ? t.today : short(focus);
  const at = days?.findIndex((d) => d.day === focus) ?? -1;
  const current = days?.[at];
  const before = days?.[at - 1];
  const week = days?.slice(1) ?? [];
  const weekTotal = week.reduce((sum, d) => sum + d.received.amount, 0);

  const stats: MemberStat[] = [];
  if (current) {
    const pct = before?.received.amount
      ? Math.round(((current.received.amount - before.received.amount) / before.received.amount) * 100)
      : null;
    stats.push(
      {
        id: "received",
        label: t.received(focusName),
        value: current.received.amount,
        format: "taka",
        href: collectionsHref({ ...filters, day: focus }, today, "#payments"),
        chips: [
          { label: t.payments(number(current.received.payments)), tone: "brand" },
          ...(pct
            ? [
                {
                  label: t.dayBefore(`${pct > 0 ? "+" : "−"}${number(Math.abs(pct))}%`),
                  tone: pct > 0 ? ("up" as const) : ("down" as const),
                },
              ]
            : []),
        ],
        note: current.rejected.payments
          ? t.returned(number(current.rejected.payments), taka(current.rejected.amount))
          : undefined,
      },
      {
        id: "accepted",
        label: `${t.accepted} · ${focusName}`,
        value: current.approved.amount,
        format: "taka",
        href: "/admin/members/payments?status=approved",
        chips: [{ label: t.payments(number(current.approved.payments)), tone: "success" }],
      },
      {
        id: "waiting",
        label: `${t.waiting} · ${focusName}`,
        value: current.pending.amount,
        format: "taka",
        href: "/admin/members/payments",
        alert: Boolean(current.pending.payments || waiting),
        chips: [{ label: t.payments(number(current.pending.payments)), tone: current.pending.payments ? "warning" : "neutral" }],
        note: waiting === null ? t.allWaitingFailed : waiting ? t.allWaiting(number(waiting)) : t.allWaitingNone,
      }
    );
  }
  if (renewals) {
    stats.push({
      id: "renewals",
      label: t.renewals,
      value: renewals.ending + renewals.lapsed,
      format: "number",
      href: "/admin/members/outreach?standing=renewal",
      chips: [
        { label: t.ending(number(renewals.ending)), tone: "neutral" },
        { label: t.lapsed(number(renewals.lapsed)), tone: renewals.lapsed ? "warning" : "neutral" },
      ],
      note: t.fees(taka(fees.monthly_fee), taka(fees.yearly_fee)),
    });
  }

  const columns: CollectionColumn[] = week.map((d) => ({
    day: d.day,
    label: column(d.day),
    name: long(d.day),
    accepted: d.approved.amount,
    waiting: d.pending.amount,
    // A second click on the day in view shows all seven again.
    href: collectionsHref({ ...filters, day: filters.day === d.day ? "" : d.day }, today),
    selected: filters.day === d.day,
  }));
  const methods = dayRows
    ? methodTotals(
        filters.method ? dayRows.filter((row) => row.method === filters.method) : dayRows,
        filters.day ? [filters.day] : week.map((d) => d.day)
      )
    : [];
  const methodPeak = methods[0]?.amount || 1;

  const laterTo = addDays(filters.to, WINDOW_DAYS);
  const exportQuery = collectionQuery(filters, today);
  // Merged, or the base's transparent border wins over the outline's.
  const step = cn(buttonVariants({ variant: "outline" }));

  return (
    <div className="@container mx-auto max-w-7xl space-y-6">
      {filters.to === today && <LiveRefresh />}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-3xl tracking-tight text-ink-900">{t.title}</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-600">
            {t.intro} {filters.to === today && t.live}
          </p>
        </div>
        {/* A plain link: a prefetch would build the file for nobody. */}
        <a
          href={`/admin/members/collections/export${exportQuery ? `?${exportQuery}` : ""}`}
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          <FileDown aria-hidden="true" />
          {t.csv}
        </a>
      </div>

      {!days && <p className={failedClass}>{t.failed}</p>}
      {stats.length > 0 && <MemberStatCards stats={stats} locale={locale} open={t.open} />}

      <form
        key={exportQuery}
        action="/admin/members/collections"
        method="get"
        className={cn(panelClass, "flex flex-wrap items-end gap-3 p-4")}
      >
        <label className="min-w-40 flex-1 text-sm font-medium text-ink-700 @xl:flex-none">
          {t.lastDay}
          <input type="date" name="to" defaultValue={filters.to} max={today} className={cn(fieldClass, "mt-1.5")} />
        </label>
        <label className="min-w-40 flex-1 text-sm font-medium text-ink-700 @xl:flex-none">
          {t.method}
          <select name="method" defaultValue={filters.method} className={cn(fieldClass, "mt-1.5")}>
            <option value="">{t.anyMethod}</option>
            {paymentMethods.map((m) => (
              <option key={m} value={m}>
                {paymentMethodLabels[m][locale]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={buttonVariants()}>
          {t.show}
        </button>
        <span className="flex gap-2 @xl:ms-auto">
          <Link href={collectionsHref({ ...filters, day: "", to: addDays(filters.to, -WINDOW_DAYS) }, today)} className={step}>
            <ChevronLeft aria-hidden="true" />
            {t.earlier}
          </Link>
          {filters.to < today && (
            <Link href={collectionsHref({ ...filters, day: "", to: laterTo > today ? today : laterTo }, today)} className={step}>
              {t.later}
              <ChevronRight aria-hidden="true" />
            </Link>
          )}
        </span>
      </form>

      {days && (
        <div className="grid gap-4 @4xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <section aria-labelledby="week" className={cn(panelClass, "min-w-0 p-5")}>
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="week" className="text-xl text-ink-900">
                {t.chart(short(week[0].day), short(filters.to))}
              </h2>
              <p className="text-sm font-semibold tabular-nums text-ink-900">{t.chartTotal(taka(weekTotal))}</p>
              <p className="w-full text-sm text-ink-600">{t.chartHint}</p>
            </div>
            <CollectionChart
              columns={columns}
              format={taka}
              copy={{ accepted: t.status.approved, waiting: t.waiting, total: t.total, day: t.day, table: t.table, empty: t.chartEmpty }}
            />
          </section>

          <section aria-labelledby="methods" className={cn(panelClass, "p-5")}>
            <h2 id="methods" className="text-xl text-ink-900">
              {t.byMethod}
            </h2>
            <p className="mt-1 text-sm text-ink-600">
              {filters.day ? long(filters.day) : t.chart(short(week[0].day), short(filters.to))} · {t.byMethodHint}
            </p>
            {methods.length === 0 ? (
              <p className="mt-5 text-sm text-ink-600">{t.listEmpty}</p>
            ) : (
              <ul className="mt-5 space-y-4">
                {methods.map((m) => (
                  <li key={m.method}>
                    <span className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-medium text-ink-900">{paymentMethodLabels[m.method][locale]}</span>
                      <span className="tabular-nums text-ink-900">{taka(m.amount)}</span>
                    </span>
                    <span className="mt-1.5 block h-2 rounded-full bg-ink-100" aria-hidden="true">
                      <span
                        className="block h-full rounded-full bg-brand-600"
                        style={{ width: `max(${(m.amount / methodPeak) * 100}%, 0.5rem)` }}
                      />
                    </span>
                    <span className="mt-1 block text-xs text-ink-600">{t.payments(number(m.payments))}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      <section id="payments" aria-labelledby="payments-title" className={cn(panelClass, "scroll-mt-24 overflow-hidden")}>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4">
          <div>
            <h2 id="payments-title" className="text-xl text-ink-900">
              {t.list}
              {filters.day && <span className="text-ink-600"> · {long(filters.day)}</span>}
            </h2>
            <p className="mt-0.5 text-sm text-ink-600">{t.listHint}</p>
          </div>
          {filters.day && (
            <Link href={collectionsHref({ ...filters, day: "" }, today)} scroll={false} className={buttonVariants({ variant: "ghost" })}>
              <X aria-hidden="true" />
              {t.allDays}
            </Link>
          )}
        </div>
        {!payments ? (
          <p className="border-t border-ink-200 px-5 py-6 text-sm text-danger">{t.listFailed}</p>
        ) : payments.length === 0 ? (
          <p className="border-t border-ink-200 px-5 py-10 text-center text-sm text-ink-600">{t.listEmpty}</p>
        ) : (
          <ul className="divide-y divide-ink-100 border-t border-ink-200">
            {payments.map((p) => (
              <li
                key={p.id}
                className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-5 py-3 @3xl:grid-cols-[2.75rem_minmax(0,1.3fr)_minmax(0,1fr)_7rem_9rem]"
              >
                <span className="relative size-11 overflow-hidden rounded-full bg-surface-sunken" aria-hidden="true">
                  {p.member?.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.member.photo_url} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <UserRound className="absolute inset-0 m-auto size-5 text-ink-400" />
                  )}
                </span>
                <span className="min-w-0">
                  {p.member ? (
                    <LedgerLink
                      memberId={p.member.id}
                      className="-mb-1 block truncate py-2 font-medium text-ink-900 hover:text-brand-700 hover:underline"
                    >
                      {(locale === "en" && p.member.full_name_en) || p.member.full_name}
                    </LedgerLink>
                  ) : (
                    <span className="block text-ink-600">{t.removed}</span>
                  )}
                  <span className="block text-xs text-ink-600">
                    {[
                      planLabels[p.plan][locale],
                      p.months === null ? null : p.months === 12 ? t.year : t.months(number(p.months)),
                      p.admission ? t.admission : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span className="col-start-2 row-start-2 min-w-0 text-sm text-ink-700 @3xl:col-start-auto @3xl:row-start-auto">
                  {paymentMethodLabels[p.method][locale]}
                  <span className="block font-mono text-xs break-all text-ink-600">{p.trx_id}</span>
                </span>
                <span className="col-start-3 row-start-1 text-end text-base font-semibold tabular-nums text-ink-900 @3xl:col-start-auto @3xl:row-start-auto">
                  {taka(p.amount)}
                </span>
                <span className="col-start-3 row-start-2 flex flex-col items-end gap-1 @3xl:col-start-auto @3xl:row-start-auto">
                  {p.status === "pending" ? (
                    <Link
                      href={`/admin/members/payments#payment-${p.id}`}
                      className="inline-flex h-11 items-center gap-1 rounded-lg border border-warning-line bg-warning-soft px-3 text-sm font-medium whitespace-nowrap text-warning transition-ui hover:border-warning"
                    >
                      {t.review}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  ) : (
                    <Badge tone={statusTone[p.status]} size="sm">
                      {t.status[p.status]}
                    </Badge>
                  )}
                  <time dateTime={p.created_at} className="text-xs whitespace-nowrap text-ink-600">
                    {filters.day ? "" : `${short(dhakaDay(p.created_at))}, `}
                    {time.format(new Date(p.created_at))}
                  </time>
                </span>
              </li>
            ))}
          </ul>
        )}
        {payments && payments.length >= limit && (
          <p className="border-t border-ink-200 bg-surface-sunken/60 px-5 py-3 text-sm text-ink-700">{t.listLimit(number(limit))}</p>
        )}
      </section>
    </div>
  );
}

/** The Dhaka calendar day of a timestamp, YYYY-MM-DD. */
function dhakaDay(iso: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date(iso));
}
