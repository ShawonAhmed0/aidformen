import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Download,
  FileCheck2,
  FileSpreadsheet,
  Mail,
  MessageCircle,
  Phone,
  Search,
  UserRound,
} from "lucide-react";

import { Sparkline, type SparkPoint } from "@/components/admin/Sparkline";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  filterMembers,
  getAllMembers,
  getMemberGrowth,
  memberQuery,
  memberSegments,
  needsRenewal,
  NO_DISTRICT,
  parseMemberFilters,
  type MemberListRow,
  type MemberSegment,
} from "@/lib/content/members";
import { getAdminLocale } from "@/lib/i18n/admin-server";
import { formatTaka } from "@/lib/i18n/membership";
import { addDays, buildGrowthSeries, dhakaToday, type GrowthRow } from "@/lib/members/growth";
import {
  bloodGroups,
  districtLabel,
  memberRoles,
  memberTagLabels,
  NEW_MEMBER_DAYS,
  professionLabel,
  professions,
  roleLabel,
  sortedDistricts,
  standingLabels,
  type MemberStanding,
} from "@/lib/types/members";
import { cn } from "@/lib/utils";

const copy = {
  bn: {
    title: "সদস্য তালিকা",
    intro:
      "নিবন্ধিত সকল সদস্য। নাম, সদস্য নম্বর, ফোন বা ইমেইল দিয়ে খুঁজুন; জেলা, পেশা, আগ্রহ ও সদস্যপদ অনুযায়ী ছাঁকুন। ছাঁকনিগুলো একসাথে কাজ করে।",
    total: "মোট সদস্য",
    newMembers: `নতুন (গত ${NEW_MEMBER_DAYS} দিনে)`,
    paid: "ফি পরিশোধিত",
    priority: "অগ্রাধিকার ফলো-আপ",
    pending: "পেমেন্ট যাচাই বাকি",
    search: "খুঁজুন",
    searchPlaceholder: "নাম, সদস্য নম্বর, ফোন বা ইমেইল",
    standing: "সদস্যপদ",
    anyStanding: "সব",
    paidOption: "ফি পরিশোধিত (সক্রিয় ও আজীবন)",
    pendingOption: "পেমেন্ট যাচাই বাকি",
    renewalOption: "নবায়ন বাকি",
    renewals: "নবায়নের জন্য যোগাযোগ করুন (৩০ দিনে শেষ হবে বা সম্প্রতি শেষ হয়েছে)",
    endsOn: (d: string) => `মেয়াদ ${d}`,
    district: "জেলা",
    anyDistrict: "সব জেলা",
    noDistrict: "জেলা দেওয়া নেই",
    profession: "পেশা",
    anyProfession: "সব পেশা",
    role: "যুক্ত হতে চান",
    anyRole: "যেকোনো",
    segment: "তালিকা",
    anySegment: "সবাই",
    newSegment: `নতুন (গত ${NEW_MEMBER_DAYS} দিনে)`,
    blood: "রক্ত",
    anyBlood: "সব",
    apply: "দেখান",
    clear: "ছাঁকনি মুছুন",
    csv: "CSV",
    excel: "Excel",
    shown: (n: string, total: string) => `${total} জনের মধ্যে ${n} জন`,
    empty: "এই ছাঁকনিতে কোনো সদস্য নেই।",
    none: "এখনো কেউ নিবন্ধন করেননি।",
    failed: "সদস্য তালিকা পড়া যায়নি। মাইগ্রেশন 0024 চালানো হয়েছে কি?",
    noId: "নম্বর নেই",
    joined: "নিবন্ধন",
    newBadge: "নতুন",
    byDistrict: "জেলা অনুযায়ী",
    byDistrictHint: "জেলায় ক্লিক করলে তালিকা সেই জেলায় সীমিত হয়। অন্য ছাঁকনিগুলো বহাল থাকে।",
    colTotal: "মোট",
    colNew: "নতুন",
    colPaid: "পরিশোধিত",
    colPriority: "অগ্রাধিকার",
    noDistricts: "এই ছাঁকনিতে কেউ নেই।",
    allDistricts: "সব জেলা দেখুন",
    statusTitle: "সদস্যপদের অবস্থা",
    statusEmpty: "এই ছাঁকনিতে কেউ নেই।",
    statusBar: (parts: string) => `সদস্যপদের অবস্থা: ${parts}`,
    paidFree: (paid: string, free: string) => `পরিশোধিত ${paid} · ফ্রি ${free}`,
    pendingSplit: (general: string, lifetime: string) => `সাধারণ ${general} · আজীবন ${lifetime}`,
    pendingNone: "কিছু বাকি নেই",
    change: (pct: string) => `আগের ৩০ দিনের চেয়ে ${pct}`,
    noPrevious: "আগের ৩০ দিনে কেউ ছিল না",
    dues: "গৃহীত ফি (মোট)",
    duesYear: (amount: string) => `গত ১২ মাসে ${amount}`,
    quick: "দ্রুত খুঁজুন",
    advisors: "উপদেষ্টা খুঁজুন",
    volunteers: "স্বেচ্ছাসেবক",
    donors: "দাতা",
    tabsLabel: "সদস্যপদ অনুযায়ী",
    all: "সবাই",
    colMember: "সদস্য",
    colWork: "পেশা ও ভূমিকা",
    colContact: "যোগাযোগ",
    colAction: "কাজ",
    call: (name: string) => `${name}-কে কল করুন`,
    whatsapp: (name: string) => `${name}-কে WhatsApp করুন`,
    email: (name: string) => `${name}-কে ইমেইল করুন`,
    review: "পেমেন্ট যাচাই",
    open: "দেখুন",
    openName: (name: string) => `${name}-এর প্রোফাইল`,
    idProof: "পরিচয়ের প্রমাণ দেওয়া",
  },
  en: {
    title: "Members",
    intro:
      "Everyone who has registered. Search by name, member ID, phone or email; filter by district, profession, involvement and membership. Filters combine.",
    total: "Total members",
    newMembers: `New (last ${NEW_MEMBER_DAYS} days)`,
    paid: "Paid",
    priority: "Priority follow-up",
    pending: "Payments to check",
    search: "Search",
    searchPlaceholder: "Name, member ID, phone or email",
    standing: "Membership",
    anyStanding: "All",
    paidOption: "Paid (active and lifetime)",
    pendingOption: "Payment to check",
    renewalOption: "Renewal due",
    renewals: "Due a renewal call (ending within 30 days or recently lapsed)",
    endsOn: (d: string) => `Ends ${d}`,
    district: "District",
    anyDistrict: "All districts",
    noDistrict: "No district given",
    profession: "Profession",
    anyProfession: "All professions",
    role: "Involvement",
    anyRole: "Any",
    segment: "List",
    anySegment: "Everyone",
    newSegment: `New (last ${NEW_MEMBER_DAYS} days)`,
    blood: "Blood",
    anyBlood: "All",
    apply: "Show",
    clear: "Clear filters",
    csv: "CSV",
    excel: "Excel",
    shown: (n: string, total: string) => `${n} of ${total}`,
    empty: "No members match these filters.",
    none: "Nobody has registered yet.",
    failed: "Could not read the members. Has migration 0024 been run?",
    noId: "No ID yet",
    joined: "Registered",
    newBadge: "New",
    byDistrict: "By district",
    byDistrictHint: "Click a district to narrow the list to it. Your other filters stay on.",
    colTotal: "Total",
    colNew: "New",
    colPaid: "Paid",
    colPriority: "Priority",
    noDistricts: "Nobody matches these filters.",
    allDistricts: "Show all districts",
    statusTitle: "Membership status",
    statusEmpty: "Nobody matches these filters.",
    statusBar: (parts: string) => `Membership status: ${parts}`,
    paidFree: (paid: string, free: string) => `${paid} paid · ${free} free`,
    pendingSplit: (general: string, lifetime: string) => `General ${general} · Lifetime ${lifetime}`,
    pendingNone: "Nothing waiting",
    change: (pct: string) => `${pct} on the previous 30 days`,
    noPrevious: "Nobody in the previous 30 days",
    dues: "Dues accepted (all time)",
    duesYear: (amount: string) => `${amount} in the last 12 months`,
    quick: "Quick finds",
    advisors: "Find advisors",
    volunteers: "Volunteers",
    donors: "Donors",
    tabsLabel: "By membership",
    all: "All",
    colMember: "Member",
    colWork: "Profession & involvement",
    colContact: "Contact",
    colAction: "Action",
    call: (name: string) => `Call ${name}`,
    whatsapp: (name: string) => `WhatsApp ${name}`,
    email: (name: string) => `Email ${name}`,
    review: "Review payment",
    open: "Open",
    openName: (name: string) => `${name}'s profile`,
    idProof: "ID proof given",
  },
};

const fieldClass =
  "h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground outline-none transition-ui hover:border-ink-400 focus:border-brand-600";

const standingTone: Record<MemberStanding, "success" | "warning" | "neutral" | "brand"> = {
  active: "success",
  lifetime: "brand",
  expired: "warning",
  free: "neutral",
};

/** The same colour as each status's badge, so the bar and the list agree. */
const standingFill: Record<MemberStanding, string> = {
  active: "bg-success",
  lifetime: "bg-brand-600",
  expired: "bg-warning",
  free: "bg-ink-300",
};

const STANDING_ORDER = ["active", "lifetime", "expired", "free"] as const;

const contactIcon =
  "inline-flex size-11 items-center justify-center rounded-lg text-ink-500 transition-ui hover:bg-brand-50 hover:text-brand-700";

const reviewClass =
  "inline-flex h-11 items-center gap-1.5 rounded-lg border border-warning-line bg-warning-soft px-3 text-sm font-medium whitespace-nowrap text-warning transition-ui hover:border-warning";

/** The payment queue, scrolled to this member's payment. */
const reviewHref = (paymentId: string) => `/admin/members/payments#payment-${paymentId}`;

const kpiCard =
  "flex min-h-32 min-w-0 flex-col gap-0.5 rounded-xl border border-ink-200 bg-surface px-4 py-3 shadow-xs transition-ui hover:border-brand-300";

const isPaid = (m: MemberListRow) => m.standing === "active" || m.standing === "lifetime";

type DistrictRow = { id: string; label: string; total: number; fresh: number; paid: number; priority: number };

/** One row per district that has anyone in it, biggest first. */
function districtBreakdown(members: MemberListRow[], locale: "bn" | "en", noDistrict: string): DistrictRow[] {
  const rows = new Map<string, DistrictRow>();
  for (const m of members) {
    const id = m.district ?? NO_DISTRICT;
    const row = rows.get(id) ?? {
      id,
      label: m.district ? (districtLabel(m.district, locale) ?? m.district) : noDistrict,
      total: 0,
      fresh: 0,
      paid: 0,
      priority: 0,
    };
    row.total += 1;
    if (m.isNew) row.fresh += 1;
    if (isPaid(m)) row.paid += 1;
    if (m.tags.includes("priority")) row.priority += 1;
    rows.set(id, row);
  }
  const collator = new Intl.Collator(locale === "bn" ? "bn" : "en");
  return [...rows.values()].sort(
    (a, b) =>
      // "No district given" goes last, whatever its size.
      Number(a.id === NO_DISTRICT) - Number(b.id === NO_DISTRICT) ||
      b.total - a.total ||
      collator.compare(a.label, b.label)
  );
}

/** Joined in the window before the "new" one: the same rolling rule, one window earlier. */
function joinedWindowBefore(m: MemberListRow, now: number = Date.now()) {
  const age = now - new Date(m.created_at).getTime();
  return age >= NEW_MEMBER_DAYS * 86_400_000 && age < 2 * NEW_MEMBER_DAYS * 86_400_000;
}

/** Last-30-day and last-12-month figures from member_growth(), which counts past the API's row cap. */
function trends(rows: GrowthRow[], locale: "bn" | "en") {
  const tag = locale === "bn" ? "bn-BD" : "en-GB";
  const number = (n: number) => n.toLocaleString(tag);
  const dayName = new Intl.DateTimeFormat(tag, { day: "numeric", month: "long", timeZone: "UTC" });
  const monthName = new Intl.DateTimeFormat(tag, { month: "long", year: "numeric", timeZone: "UTC" });
  const asDate = (day: string) => new Date(`${day}T00:00:00Z`);

  const today = dhakaToday();
  const byDay = new Map(rows.map((row) => [row.day, Number(row.registrations) || 0]));
  const daily: SparkPoint[] = Array.from({ length: NEW_MEMBER_DAYS }, (_, i) => {
    const day = addDays(today, i - (NEW_MEMBER_DAYS - 1));
    const value = byDay.get(day) ?? 0;
    return { name: dayName.format(asDate(day)), value, display: number(value) };
  });

  const joined = buildGrowthSeries(rows, "registrations", "365", today);
  let running = joined.before;
  const cumulative: SparkPoint[] = joined.buckets.map((bucket) => {
    running += bucket.value;
    return { name: monthName.format(asDate(bucket.start)), value: running, display: number(running) };
  });

  const dues = buildGrowthSeries(rows, "dues", "365", today);
  const monthlyDues: SparkPoint[] = dues.buckets.map((bucket) => ({
    name: monthName.format(asDate(bucket.start)),
    value: bucket.value,
    display: formatTaka(bucket.value, locale),
  }));

  return {
    daily,
    cumulative,
    monthlyDues,
    duesYear: dues.total,
    duesAll: rows.reduce((sum, row) => sum + (Number(row.dues) || 0), 0),
  };
}

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, locale] = await Promise.all([searchParams, getAdminLocale()]);
  const t = copy[locale];
  const filters = parseMemberFilters(params);
  const [result, growth] = await Promise.all([getAllMembers(), getMemberGrowth()]);
  const number = (n: number) => n.toLocaleString(locale === "bn" ? "bn-BD" : "en-GB");
  const percent = (part: number, whole: number) =>
    `${number(whole ? Math.round((part / whole) * 100) : 0)}%`;
  const date = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });

  if (!result.ok) {
    return (
      <div className="mx-auto max-w-6xl">
        <h1 className="text-2xl tracking-tight text-ink-900">{t.title}</h1>
        <p className="mt-4 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{t.failed}</p>
      </div>
    );
  }

  const all = result.members;
  const rows = filterMembers(all, filters);
  const count = (fn: (m: MemberListRow) => boolean) => all.filter(fn).length;
  const pendingCount = count((m) => m.pendingPayment);
  const renewalCount = count((m) => needsRenewal(m));
  const query = memberQuery(filters);

  // The summary cards count everyone; their links start a fresh view.
  const paidCount = count(isPaid);
  const freeCount = count((m) => m.standing === "free");
  const newCount = count((m) => m.isNew);
  const previousNew = count((m) => joinedWindowBefore(m));
  const change = previousNew ? Math.round(((newCount - previousNew) / previousNew) * 100) : null;
  const pendingGeneral = count((m) => m.pendingPayment && m.pendingPlan === "general");
  const trend = growth.ok ? trends(growth.rows, locale) : null;
  // Each breakdown honours every filter except its own, so clicking in it
  // narrows the list without the other numbers jumping to zero.
  const districtRows = districtBreakdown(filterMembers(all, { ...filters, district: "" }), locale, t.noDistrict);
  const standingBase = filterMembers(all, { ...filters, standing: "" });
  const standingCounts = STANDING_ORDER.map((standing) => ({
    standing,
    label: standingLabels[standing][locale],
    value: standingBase.filter((m) => m.standing === standing).length,
  }));

  const segmentLabel = (segment: MemberSegment) =>
    segment === "new" ? t.newSegment : memberTagLabels[segment][locale];

  // Shortcuts to filters the form already has, each counted against the others.
  const quickFinds = [
    { label: t.advisors, next: { role: "advisor" } },
    { label: t.volunteers, next: { role: "volunteer" } },
    { label: t.donors, next: { role: "donor" } },
    { label: memberTagLabels.priority[locale], next: { segment: "priority" } },
    { label: memberTagLabels.media_lead[locale], next: { segment: "media_lead" } },
    { label: memberTagLabels.researcher[locale], next: { segment: "researcher" } },
  ].map((quick) => {
    const next = { ...filters, ...quick.next } as typeof filters;
    const current = Object.entries(quick.next).every(([key, value]) => filters[key as keyof typeof filters] === value);
    // A second click on the chip in use takes its filter off again.
    const off = { ...filters, ...Object.fromEntries(Object.keys(quick.next).map((key) => [key, ""])) } as typeof filters;
    return {
      ...quick,
      current,
      href: `/admin/members?${memberQuery(current ? off : next)}`,
      total: filterMembers(all, next).length,
    };
  });

  const tabs = [
    { id: "", label: t.all, total: standingBase.length },
    { id: "pending", label: t.pendingOption, total: standingBase.filter((m) => m.pendingPayment).length },
    ...standingCounts.map((s) => ({ id: s.standing as string, label: s.label, total: s.value })),
    { id: "renewal", label: t.renewalOption, total: standingBase.filter((m) => needsRenewal(m)).length },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl tracking-tight text-ink-900">{t.title}</h1>
        <p className="mt-1.5 text-sm text-ink-500">{t.intro}</p>
      </div>

      {renewalCount > 0 && filters.standing !== "renewal" && (
        <Link
          href={`/admin/members?${memberQuery({ ...filters, standing: "renewal" })}`}
          className="flex items-center gap-3 rounded-xl border border-ink-200 bg-surface px-4 py-3 text-sm font-medium text-ink-800 transition-ui hover:border-brand-300"
        >
          <BellRing className="size-5 text-warning" aria-hidden="true" />
          {t.renewals}: {number(renewalCount)}
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Link href="/admin/members" className={kpiCard}>
          <span className="text-xs font-medium text-ink-500">{t.total}</span>
          <span className="font-display text-2xl text-ink-900 sm:text-3xl">{number(all.length)}</span>
          <span className="text-xs text-ink-600">{t.paidFree(number(paidCount), number(freeCount))}</span>
          {trend && <Sparkline kind="line" points={trend.cumulative} className="mt-auto pt-3" />}
        </Link>

        <Link
          href="/admin/members/payments"
          className={cn(kpiCard, pendingCount > 0 && "border-warning-line bg-warning-soft hover:border-warning")}
        >
          <span className={cn("text-xs font-medium", pendingCount > 0 ? "text-warning" : "text-ink-500")}>{t.pending}</span>
          <span className="flex items-baseline gap-2">
            <span className="font-display text-2xl text-ink-900 sm:text-3xl">{number(pendingCount)}</span>
            {pendingCount > 0 && <ArrowRight className="size-4 text-warning" aria-hidden="true" />}
          </span>
          <span className="text-xs text-ink-700">
            {pendingCount > 0
              ? t.pendingSplit(number(pendingGeneral), number(pendingCount - pendingGeneral))
              : t.pendingNone}
          </span>
        </Link>

        <Link href="/admin/members?segment=new" className={kpiCard}>
          <span className="text-xs font-medium text-ink-500">{t.newMembers}</span>
          <span className="font-display text-2xl text-ink-900 sm:text-3xl">{number(newCount)}</span>
          <span className="text-xs text-ink-600">
            {change === null
              ? t.noPrevious
              : t.change(`${change > 0 ? "+" : change < 0 ? "−" : ""}${number(Math.abs(change))}%`)}
          </span>
          {trend && <Sparkline kind="columns" points={trend.daily} className="mt-auto pt-3" />}
        </Link>

        <Link href="/admin/members/growth?metric=dues&range=365" className={kpiCard}>
          <span className="text-xs font-medium text-ink-500">{t.dues}</span>
          <span className="font-display text-2xl text-ink-900 sm:text-3xl">{trend ? formatTaka(trend.duesAll, locale) : "—"}</span>
          {trend && <span className="text-xs text-ink-600">{t.duesYear(formatTaka(trend.duesYear, locale))}</span>}
          {trend && <Sparkline kind="columns" points={trend.monthlyDues} className="mt-auto pt-3" />}
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section aria-labelledby="by-district" className="rounded-xl border border-ink-200 bg-surface shadow-xs">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 pt-4">
            <h2 id="by-district" className="text-base font-semibold text-ink-900">
              {t.byDistrict}
            </h2>
            {filters.district && (
              <Link
                href={`/admin/members?${memberQuery({ ...filters, district: "" })}`}
                className="text-sm font-medium text-brand-700 hover:underline"
              >
                {t.allDistricts}
              </Link>
            )}
          </div>
          <p className="px-4 pt-1 text-xs text-ink-500">{t.byDistrictHint}</p>
          {districtRows.length === 0 ? (
            <p className="px-4 py-6 text-sm text-ink-500">{t.noDistricts}</p>
          ) : (
            <div className="mt-3 max-h-80 overflow-y-auto border-t border-ink-100">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-surface-sunken text-xs text-ink-600">
                  <tr>
                    <th scope="col" className="px-4 py-2 text-start font-medium">
                      {t.district}
                    </th>
                    <th scope="col" className="px-2 py-2 text-end font-medium">
                      {t.colTotal}
                    </th>
                    <th scope="col" className="px-2 py-2 text-end font-medium">
                      {t.colNew}
                    </th>
                    <th scope="col" className="px-2 py-2 text-end font-medium">
                      {t.colPaid}
                    </th>
                    <th scope="col" className="py-2 pe-4 ps-2 text-end font-medium">
                      {t.colPriority}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100 tabular-nums text-ink-700">
                  {districtRows.map((row) => {
                    const current = filters.district === row.id;
                    return (
                      <tr key={row.id} className={cn(current && "bg-brand-50")}>
                        <th scope="row" className="px-4 py-0 text-start font-normal">
                          <Link
                            href={`/admin/members?${memberQuery({ ...filters, district: row.id })}`}
                            aria-current={current ? "true" : undefined}
                            className={cn(
                              "flex min-h-11 items-center font-medium text-brand-700 hover:underline",
                              row.id === NO_DISTRICT && "font-normal text-ink-600"
                            )}
                          >
                            {row.label}
                          </Link>
                        </th>
                        <td className="px-2 text-end font-semibold text-ink-900">{number(row.total)}</td>
                        <td className="px-2 text-end">{number(row.fresh)}</td>
                        <td className="px-2 text-end">{number(row.paid)}</td>
                        <td className="pe-4 ps-2 text-end">{number(row.priority)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-labelledby="by-status" className="self-start rounded-xl border border-ink-200 bg-surface p-4 shadow-xs">
          <h2 id="by-status" className="text-base font-semibold text-ink-900">
            {t.statusTitle}
          </h2>
          {standingBase.length === 0 ? (
            <p className="mt-3 text-sm text-ink-500">{t.statusEmpty}</p>
          ) : (
            <>
              {/* Thin segmented bar: no text on it; the list below names every
                  part with its count, and each part has a hover title. */}
              <div
                role="img"
                aria-label={t.statusBar(
                  standingCounts.map((s) => `${s.label} ${number(s.value)}`).join(", ")
                )}
                className="mt-4 flex h-2 w-full gap-0.5"
              >
                {standingCounts
                  .filter((s) => s.value > 0)
                  .map((s) => (
                    <span
                      key={s.standing}
                      title={`${s.label}: ${number(s.value)} (${percent(s.value, standingBase.length)})`}
                      className={cn("h-full rounded-full", standingFill[s.standing])}
                      style={{ flexGrow: s.value, flexBasis: 0 }}
                    />
                  ))}
              </div>
              <ul className="mt-3 divide-y divide-ink-100">
                {standingCounts.map((s) => (
                  <li key={s.standing}>
                    <Link
                      href={`/admin/members?${memberQuery({ ...filters, standing: s.standing })}`}
                      aria-current={filters.standing === s.standing ? "true" : undefined}
                      className="flex min-h-11 items-center gap-3 text-sm text-ink-700 hover:text-brand-700"
                    >
                      <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", standingFill[s.standing])} />
                      <span className="flex-1">{s.label}</span>
                      <span className="tabular-nums font-semibold text-ink-900">{number(s.value)}</span>
                      <span className="w-11 text-end tabular-nums text-ink-500">
                        {percent(s.value, standingBase.length)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      {/* Keyed on the filters: the selects are uncontrolled, and without a
          remount a click in the district table or the status list would
          leave them showing the old values, which "Show" would then submit. */}
      <form
        key={query}
        action="/admin/members"
        method="get"
        className="grid grid-cols-2 gap-3 rounded-xl border border-ink-200 bg-surface p-4 shadow-xs sm:grid-cols-3 lg:grid-cols-4"
      >
        <label className="col-span-2 text-sm font-medium text-ink-700 sm:col-span-3 lg:col-span-2">
          {t.search}
          <span className="relative mt-1.5 block">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
            <input name="q" defaultValue={filters.q} placeholder={t.searchPlaceholder} className={cn(fieldClass, "pl-9")} />
          </span>
        </label>
        <label className="text-sm font-medium text-ink-700">
          {t.segment}
          <select name="segment" defaultValue={filters.segment} className={cn(fieldClass, "mt-1.5")}>
            <option value="">{t.anySegment}</option>
            {memberSegments.map((segment) => (
              <option key={segment} value={segment}>
                {segmentLabel(segment)}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-ink-700">
          {t.standing}
          <select name="standing" defaultValue={filters.standing} className={cn(fieldClass, "mt-1.5")}>
            <option value="">{t.anyStanding}</option>
            {STANDING_ORDER.map((s) => (
              <option key={s} value={s}>
                {standingLabels[s][locale]}
              </option>
            ))}
            <option value="paid">{t.paidOption}</option>
            <option value="pending">{t.pendingOption}</option>
            <option value="renewal">{t.renewalOption}</option>
          </select>
        </label>
        <label className="text-sm font-medium text-ink-700">
          {t.district}
          <select name="district" defaultValue={filters.district} className={cn(fieldClass, "mt-1.5")}>
            <option value="">{t.anyDistrict}</option>
            {sortedDistricts(locale).map((d) => (
              <option key={d.id} value={d.id}>
                {d[locale]}
              </option>
            ))}
            <option value={NO_DISTRICT}>{t.noDistrict}</option>
          </select>
        </label>
        <label className="text-sm font-medium text-ink-700">
          {t.profession}
          <select name="profession" defaultValue={filters.profession} className={cn(fieldClass, "mt-1.5")}>
            <option value="">{t.anyProfession}</option>
            {professions.map((p) => (
              <option key={p.id} value={p.id}>
                {p[locale]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-ink-700">
          {t.role}
          <select name="role" defaultValue={filters.role} className={cn(fieldClass, "mt-1.5")}>
            <option value="">{t.anyRole}</option>
            {memberRoles.map((r) => (
              <option key={r.id} value={r.id}>
                {r[locale]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-ink-700">
          {t.blood}
          <select name="blood" defaultValue={filters.blood} className={cn(fieldClass, "mt-1.5")}>
            <option value="">{t.anyBlood}</option>
            {bloodGroups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={buttonVariants({ className: "self-end" })}>
          {t.apply}
        </button>
      </form>

      <nav aria-label={t.quick} className="flex flex-wrap items-center gap-2">
        <span className="me-1 text-sm font-medium text-ink-600">{t.quick}</span>
        {quickFinds.map((quick) => (
          <Link
            key={quick.label}
            href={quick.href}
            aria-current={quick.current ? "true" : undefined}
            className={cn(
              "inline-flex h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-ui",
              quick.current
                ? "border-brand-800 bg-brand-800 text-white"
                : "border-ink-200 bg-surface text-ink-700 hover:border-brand-300 hover:text-brand-800"
            )}
          >
            {quick.label}
            <span className={cn("tabular-nums", quick.current ? "text-brand-100" : "text-ink-500")}>{number(quick.total)}</span>
          </Link>
        ))}
      </nav>

      <section aria-label={t.title} className="overflow-hidden rounded-xl border border-ink-200 bg-surface shadow-xs">
        {/* Wraps rather than scrolls sideways: every status stays in view. */}
        <nav aria-label={t.tabsLabel} className="flex flex-wrap gap-1.5 border-b border-ink-200 p-2">
          {tabs.map((tab) => {
            const current = filters.standing === tab.id;
            return (
              <Link
                key={tab.id || "all"}
                href={`/admin/members?${memberQuery({ ...filters, standing: tab.id as typeof filters.standing })}`}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "inline-flex h-11 items-center gap-2 rounded-full px-3.5 text-sm whitespace-nowrap transition-ui",
                  current ? "bg-brand-800 font-semibold text-white" : "text-ink-700 hover:bg-brand-50 hover:text-brand-800"
                )}
              >
                {tab.label}
                <span
                  className={cn(
                    "rounded-full px-2 text-xs tabular-nums",
                    current ? "bg-white/15 text-white" : "bg-surface-sunken text-ink-600"
                  )}
                >
                  {number(tab.total)}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <p className="text-sm text-ink-600">
            {t.shown(number(rows.length), number(all.length))}
            {query && (
              <>
                {" · "}
                <Link href="/admin/members" className="font-medium text-brand-700 hover:underline">
                  {t.clear}
                </Link>
              </>
            )}
          </p>
          <div className="flex gap-2">
            <a href={`/admin/members/export?${query}`} className={buttonVariants({ variant: "outline" })}>
              <Download aria-hidden="true" />
              {t.csv}
            </a>
            <a href={`/admin/members/export?${memberQuery(filters, { format: "xlsx" })}`} className={buttonVariants({ variant: "outline" })}>
              <FileSpreadsheet aria-hidden="true" />
              {t.excel}
            </a>
          </div>
        </div>

        {rows.length === 0 ? (
          <p className="border-t border-ink-100 px-4 py-10 text-center text-sm text-ink-500">{all.length ? t.empty : t.none}</p>
        ) : (
          <>
            <table className="hidden w-full border-t border-ink-100 text-sm lg:table">
              <thead className="bg-surface-sunken text-xs text-ink-600">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-start font-medium">{t.colMember}</th>
                  <th scope="col" className="hidden px-3 py-2.5 text-start font-medium xl:table-cell">{t.district}</th>
                  <th scope="col" className="hidden px-3 py-2.5 text-start font-medium xl:table-cell">{t.colWork}</th>
                  <th scope="col" className="px-3 py-2.5 text-start font-medium">{t.standing}</th>
                  <th scope="col" className="px-3 py-2.5 text-start font-medium">{t.colContact}</th>
                  <th scope="col" className="py-2.5 pe-4 ps-3 text-end font-medium">
                    <span className="sr-only">{t.colAction}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {rows.map((m) => {
                  const profession = professionLabel(m.profession, locale, m.profession_other);
                  const district = districtLabel(m.district, locale);
                  const roles = m.interests ?? [];
                  return (
                    <tr key={m.id} className="align-top transition-ui hover:bg-brand-50/40">
                      <td className="px-4 py-3">
                        <div className="flex items-start gap-3">
                          <span className="relative mt-0.5 size-10 shrink-0 overflow-hidden rounded-full bg-surface-sunken">
                            {m.photo_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={m.photo_url} alt="" className="size-full object-cover" loading="lazy" />
                            ) : (
                              <UserRound className="absolute inset-0 m-auto size-5 text-ink-300" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <Link href={`/admin/members/${m.id}`} className="font-medium text-ink-900 hover:text-brand-700 hover:underline">
                              {m.full_name}
                            </Link>
                            <p className="text-xs text-ink-500">
                              <span className="tabular-nums">{m.member_code ?? t.noId}</span>
                              <span className="xl:hidden">
                                {district && ` · ${district}`}
                                {profession && ` · ${profession}`}
                              </span>
                            </p>
                            {(m.isNew || m.tags.length > 0 || m.id_document_path) && (
                              <p className="mt-1 flex flex-wrap items-center gap-1">
                                {m.isNew && (
                                  <Badge tone="brand" size="sm">
                                    {t.newBadge}
                                  </Badge>
                                )}
                                {m.tags.map((tag) => (
                                  <Badge key={tag} tone="neutral" size="sm">
                                    {memberTagLabels[tag][locale]}
                                  </Badge>
                                ))}
                                {m.id_document_path && (
                                  <span title={t.idProof} className="inline-flex items-center text-success">
                                    <FileCheck2 className="size-4" aria-hidden="true" />
                                    <span className="sr-only">{t.idProof}</span>
                                  </span>
                                )}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-3 py-3 text-ink-700 xl:table-cell">{district ?? "—"}</td>
                      <td className="hidden px-3 py-3 xl:table-cell">
                        <span className="block text-ink-800">{profession ?? "—"}</span>
                        {roles.length > 0 && (
                          <span className="mt-1 flex flex-wrap gap-1">
                            {roles.slice(0, 2).map((id) => (
                              <Badge key={id} tone="neutral" size="sm">
                                {roleLabel(id, locale)}
                              </Badge>
                            ))}
                            {roles.length > 2 && (
                              <span title={roles.slice(2).map((id) => roleLabel(id, locale)).join(", ")} className="text-xs text-ink-500">
                                +{number(roles.length - 2)}
                              </span>
                            )}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <span className="flex flex-col items-start gap-1">
                          <Badge tone={standingTone[m.standing]} size="sm">
                            {standingLabels[m.standing][locale]}
                          </Badge>
                          {m.expires_at && needsRenewal(m) && (
                            <span className="text-2xs tabular-nums text-ink-500">{t.endsOn(date.format(new Date(m.expires_at)))}</span>
                          )}
                        </span>
                      </td>
                      <td className="px-3 py-1.5">
                        <span className="flex">
                          <a href={`tel:${m.phone}`} aria-label={t.call(m.full_name)} title={m.phone} className={contactIcon}>
                            <Phone className="size-4" aria-hidden="true" />
                          </a>
                          <a
                            href={`https://wa.me/88${m.phone}`}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={t.whatsapp(m.full_name)}
                            title="WhatsApp"
                            className={contactIcon}
                          >
                            <MessageCircle className="size-4" aria-hidden="true" />
                          </a>
                          {m.email && (
                            <a href={`mailto:${m.email}`} aria-label={t.email(m.full_name)} title={m.email} className={contactIcon}>
                              <Mail className="size-4" aria-hidden="true" />
                            </a>
                          )}
                        </span>
                      </td>
                      <td className="py-1.5 pe-4 ps-3 text-end">
                        {m.pendingPaymentId ? (
                          <Link href={reviewHref(m.pendingPaymentId)} className={reviewClass}>
                            {t.review}
                            <ArrowRight className="size-4" aria-hidden="true" />
                          </Link>
                        ) : (
                          <Link
                            href={`/admin/members/${m.id}`}
                            className="inline-flex h-11 items-center rounded-lg px-3 text-sm font-medium text-brand-700 transition-ui hover:bg-brand-50"
                          >
                            {t.open}
                            <span className="sr-only"> — {t.openName(m.full_name)}</span>
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <ul className="divide-y divide-ink-100 lg:hidden">
              {rows.map((m) => {
                const profession = professionLabel(m.profession, locale, m.profession_other);
                return (
                  <li key={m.id}>
                    <Link
                      href={`/admin/members/${m.id}`}
                      className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-3 transition-ui hover:bg-brand-50/50 sm:grid-cols-[2.75rem_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
                    >
                      <span className="relative row-span-2 size-11 self-start overflow-hidden rounded-full bg-surface-sunken sm:row-span-1 sm:self-center">
                        {m.photo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={m.photo_url} alt="" className="size-full object-cover" loading="lazy" />
                        ) : (
                          <UserRound className="absolute inset-0 m-auto size-5 text-ink-300" aria-hidden="true" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-ink-900">{m.full_name}</span>
                        <span className="block truncate text-xs text-ink-500">
                          <span className="tabular-nums">{m.member_code ?? t.noId}</span>
                          {profession && ` · ${profession}`}
                        </span>
                        {(m.isNew || m.tags.length > 0) && (
                          <span className="mt-1 flex flex-wrap gap-1">
                            {m.isNew && (
                              <Badge tone="brand" size="sm">
                                {t.newBadge}
                              </Badge>
                            )}
                            {m.tags.map((tag) => (
                              <Badge key={tag} tone="neutral" size="sm">
                                {memberTagLabels[tag][locale]}
                              </Badge>
                            ))}
                          </span>
                        )}
                      </span>
                      <span className="hidden text-sm text-ink-600 sm:block">{districtLabel(m.district, locale) ?? "—"}</span>
                      <span className="hidden text-sm tabular-nums text-ink-600 sm:block">{m.phone}</span>
                      <span className="flex flex-col items-end gap-1 self-start sm:self-center">
                        <Badge tone={standingTone[m.standing]} size="sm">
                          {standingLabels[m.standing][locale]}
                        </Badge>
                        {m.pendingPayment && (
                          <Badge tone="warning" size="sm">
                            {t.pendingOption}
                          </Badge>
                        )}
                        {m.expires_at && needsRenewal(m) && (
                          <span className="text-2xs tabular-nums text-ink-500">
                            {t.endsOn(date.format(new Date(m.expires_at)))}
                          </span>
                        )}
                      </span>
                      <span className="col-start-2 text-xs text-ink-500 sm:hidden">
                        {districtLabel(m.district, locale) ?? "—"} · {m.phone} · {t.joined} {date.format(new Date(m.created_at))}
                      </span>
                    </Link>
                    {m.pendingPaymentId && (
                      <Link href={reviewHref(m.pendingPaymentId)} className={cn(reviewClass, "mx-4 mb-3")}>
                        {t.review}
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
