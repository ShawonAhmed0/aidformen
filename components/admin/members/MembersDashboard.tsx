import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCheck2,
  FileSpreadsheet,
  IdCard,
  Mail,
  MessageCircle,
  Phone,
  Search,
  SlidersHorizontal,
  TrendingUp,
  UserRound,
} from "lucide-react";

import { ApplicantQueue, ReviewPaymentButton } from "./ApplicantQueue";
import { MemberStatCards, type MemberStat, type StatChip } from "./MemberStatCards";
import type { SparkPoint } from "@/components/admin/Sparkline";
import { Reveal } from "@/components/members/Reveal";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  filterMembers,
  memberQuery,
  memberSegments,
  needsRenewal,
  NO_DISTRICT,
  type MemberFilters,
  type MemberListRow,
  type MemberSegment,
  type PaymentWithMember,
} from "@/lib/content/members";
import type { AdminLocale } from "@/lib/i18n/admin";
import { formatTaka } from "@/lib/i18n/membership";
import { addDays, buildGrowthSeries, dhakaToday, type GrowthRow } from "@/lib/members/growth";
import { buildQueueItems } from "@/lib/members/queue-items";
import {
  bloodGroups,
  districtLabel,
  hasIdCard,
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

/** The rolling window in Bengali digits, so a label never mixes the two. */
const bnDays = NEW_MEMBER_DAYS.toLocaleString("bn-BD");

const copy = {
  bn: {
    title: "সদস্য তালিকা",
    queueFailed: "অপেক্ষমাণ আবেদনগুলো পড়া যায়নি।",
    queueOpen: "পেমেন্ট পাতায় দেখুন",
    intro: "অনুমোদনের অপেক্ষায় থাকা আবেদন, সদস্যসংখ্যার গতি এবং নিবন্ধিত সকল সদস্য, এক পাতায়।",
    growthReport: "প্রবৃদ্ধির রিপোর্ট",
    settings: "ফি ও QR",
    total: "মোট সদস্য",
    newMembers: `নতুন সদস্য · গত ${bnDays} দিন`,
    pending: "অনুমোদনের অপেক্ষায়",
    openQueue: "সারি খুলুন",
    grew: (pct: string) => `${bnDays} দিনে ${pct}`,
    general: (n: string) => `সাধারণ ${n}`,
    lifetime: (n: string) => `আজীবন ${n}`,
    oldest: (d: string) => `সবচেয়ে পুরোনোটি ${d} দিন ধরে অপেক্ষায়`,
    oldestToday: "সবগুলো আজ জমা পড়েছে",
    vsYear: (pct: string) => `আগের ১২ মাসের চেয়ে ${pct}`,
    thisMonth: (amount: string) => `এই মাসে ${amount}`,
    directory: "সদস্য ডিরেক্টরি",
    directoryHint:
      "নাম, সদস্য নম্বর, ফোন বা ইমেইল দিয়ে খুঁজুন; জেলা, পেশা, আগ্রহ ও সদস্যপদ অনুযায়ী ছাঁকুন। ছাঁকনিগুলো একসাথে কাজ করে।",
    pages: "পাতা",
    previous: "আগের পাতা",
    next: "পরের পাতা",
    page: (n: string) => `পাতা ${n}`,
    showing: (from: string, to: string, total: string) => `${total} জনের মধ্যে ${from}–${to}`,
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
    newSegment: `নতুন (গত ${bnDays} দিনে)`,
    blood: "রক্ত",
    anyBlood: "সব",
    apply: "দেখান",
    clear: "ছাঁকনি মুছুন",
    csv: "CSV",
    excel: "Excel",
    matching: (n: string, total: string) => `মোট ${total} জনের মধ্যে ${n} জন মিলেছে`,
    empty: "এই ছাঁকনিতে কোনো সদস্য নেই।",
    none: "এখনো কেউ নিবন্ধন করেননি।",
    noId: "নম্বর নেই",
    idCard: "পরিচয়পত্র",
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
    paidFree: (paid: string, free: string) => `পরিশোধিত ${paid} · প্রাথমিক ${free}`,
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
    queueFailed: "The applications waiting for a decision could not be read.",
    queueOpen: "Open the payments page",
    intro: "Applications waiting for a decision, how membership is growing, and everyone who has registered, on one page.",
    growthReport: "Growth report",
    settings: "Fees & QR",
    total: "Total members",
    newMembers: `New members · ${NEW_MEMBER_DAYS} days`,
    pending: "Pending approvals",
    openQueue: "Open the queue",
    grew: (pct: string) => `${pct} in ${NEW_MEMBER_DAYS} days`,
    general: (n: string) => `General ${n}`,
    lifetime: (n: string) => `Lifetime ${n}`,
    oldest: (d: string) => `Oldest waiting ${d} ${d === "1" ? "day" : "days"}`,
    oldestToday: "All came in today",
    vsYear: (pct: string) => `${pct} on the 12 months before`,
    thisMonth: (amount: string) => `This month ${amount}`,
    directory: "Member directory",
    directoryHint:
      "Search by name, member ID, phone or email; filter by district, profession, involvement and membership. Filters combine.",
    pages: "Pages",
    previous: "Previous page",
    next: "Next page",
    page: (n: string) => `Page ${n}`,
    showing: (from: string, to: string, total: string) => `${from}–${to} of ${total}`,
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
    matching: (n: string, total: string) => `${n} of ${total} members match`,
    empty: "No members match these filters.",
    none: "Nobody has registered yet.",
    noId: "No ID yet",
    idCard: "ID card",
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
    paidFree: (paid: string, free: string) => `${paid} paid · ${free} primary`,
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

/** Members a page of the directory shows. */
const PAGE_SIZE = 25;

/** The directory under these filters. The hash lands the page on the list, past the figures and the queue. */
const listHref = (filters: MemberFilters, extra: Record<string, string> = {}) => {
  const query = memberQuery(filters, extra);
  return `/admin/members${query ? `?${query}` : ""}#directory`;
};

const panelClass = "rounded-2xl border border-ink-200 bg-surface shadow-xs";

const pagerClass =
  "grid size-11 place-items-center rounded-lg text-sm tabular-nums text-ink-700 transition-ui hover:bg-brand-50 hover:text-brand-800";

/** 1 … 4 5 6 … 12: the ends, the page in view and its neighbours; null is a gap. */
function pageNumbers(page: number, last: number): (number | null)[] {
  const keep = new Set([1, last, page - 1, page, page + 1].filter((n) => n >= 1 && n <= last));
  const sorted = [...keep].sort((a, b) => a - b);
  return sorted.flatMap((n, i) => (i > 0 && n - sorted[i - 1] > 1 ? [null, n] : [n]));
}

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
    joinedYear: joined.total,
    joinedYearBefore: joined.previous ?? 0,
    duesYear: dues.total,
    duesThisMonth: dues.buckets[dues.buckets.length - 1]?.value ?? 0,
    duesAll: rows.reduce((sum, row) => sum + (Number(row.dues) || 0), 0),
  };
}

/**
 * The members page as it is drawn: the four figures, the applicant queue, the
 * district and status breakdowns, and the directory with its filters. The
 * page reads the data and hands it over; everything counted here comes from
 * that one read.
 */
export function MembersDashboard({
  locale,
  filters,
  requestedPage,
  members,
  growth,
  queue,
}: {
  locale: AdminLocale;
  filters: MemberFilters;
  /** ?page= as given; clamped here to the pages the filtered list has. */
  requestedPage: number;
  members: MemberListRow[];
  /** member_growth() rows, or null when that read failed: the trend lines are then left out. */
  growth: GrowthRow[] | null;
  /** Pending payments, oldest first, or null when that read failed: the queue is then left out. */
  queue: PaymentWithMember[] | null;
}) {
  const t = copy[locale];
  const tag = locale === "bn" ? "bn-BD" : "en-GB";
  const number = (n: number) => n.toLocaleString(tag);
  const percent = (part: number, whole: number) =>
    `${number(whole ? Math.round((part / whole) * 100) : 0)}%`;
  /** A change as "+8.4%" / "−3%": one decimal under ten, none above. */
  const signed = (pct: number) =>
    `${pct > 0 ? "+" : pct < 0 ? "−" : ""}${Math.abs(pct).toLocaleString(tag, { maximumFractionDigits: Math.abs(pct) < 10 ? 1 : 0 })}%`;
  const date = new Intl.DateTimeFormat(tag, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });

  const all = members;
  const rows = filterMembers(all, filters);
  const count = (fn: (m: MemberListRow) => boolean) => all.filter(fn).length;
  const pendingCount = count((m) => m.pendingPayment);
  const renewalCount = count((m) => needsRenewal(m));
  const query = memberQuery(filters);

  // A page of the directory. Kept out of the filters, so exports and filter links never carry it.
  const lastPage = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Number.isInteger(requestedPage) ? Math.min(Math.max(requestedPage, 1), lastPage) : 1;
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pageHref = (n: number) => listHref(filters, n > 1 ? { page: String(n) } : {});

  const queueItems = queue ? buildQueueItems(queue, locale) : [];
  const inQueue = new Set(queueItems.map((item) => item.id));
  /** "Review payment": the approval dialog on this page, or the payments page when the queue here doesn't hold it. */
  const review = (paymentId: string, className: string) => {
    const label = (
      <>
        {t.review}
        <ArrowRight className="size-4" aria-hidden="true" />
      </>
    );
    return inQueue.has(paymentId) ? (
      <ReviewPaymentButton paymentId={paymentId} className={className}>
        {label}
      </ReviewPaymentButton>
    ) : (
      <Link href={`/admin/members/payments#payment-${paymentId}`} className={className}>
        {label}
      </Link>
    );
  };

  // The summary cards count everyone; their links start a fresh view.
  const paidCount = count(isPaid);
  const freeCount = count((m) => m.standing === "free");
  const newCount = count((m) => m.isNew);
  const previousNew = count((m) => joinedWindowBefore(m));
  const pendingGeneral = count((m) => m.pendingPayment && m.pendingPlan === "general");
  const trend = growth ? trends(growth, locale) : null;
  const oldestWait = queueItems.reduce((days, item) => Math.max(days, item.waitingDays), 0);

  // Each change is left out when there is nothing to measure it against.
  const change = (now: number, before: number, label: (pct: string) => string): StatChip | null => {
    if (!before) return null;
    const pct = ((now - before) / before) * 100;
    return { label: label(signed(pct)), tone: pct > 0 ? "up" : pct < 0 ? "down" : "neutral" };
  };
  const chips = (...list: (StatChip | null | false)[]) => list.filter((chip): chip is StatChip => Boolean(chip));

  const stats: MemberStat[] = [
    {
      id: "total",
      label: t.total,
      value: all.length,
      format: "number",
      href: "/admin/members#directory",
      chips: chips(change(all.length, all.length - newCount, t.grew)),
      note: t.paidFree(number(paidCount), number(freeCount)),
      trend: trend ? { kind: "line", points: trend.cumulative } : undefined,
    },
    {
      id: "pending",
      label: t.pending,
      value: pendingCount,
      format: "number",
      href: "#queue",
      alert: pendingCount > 0,
      chips:
        pendingCount > 0
          ? chips(
              pendingGeneral > 0 && { label: t.general(number(pendingGeneral)), tone: "brand" },
              pendingCount - pendingGeneral > 0 && { label: t.lifetime(number(pendingCount - pendingGeneral)), tone: "neutral" },
              queueItems.length > 0 && {
                label: oldestWait ? t.oldest(number(oldestWait)) : t.oldestToday,
                tone: oldestWait >= 3 ? "warning" : "neutral",
              }
            )
          : [{ label: t.pendingNone, tone: "success" }],
    },
    {
      id: "growth",
      label: t.newMembers,
      value: newCount,
      format: "number",
      href: "/admin/members/growth",
      chips: chips(
        change(newCount, previousNew, t.change),
        trend && change(trend.joinedYear, trend.joinedYearBefore, t.vsYear)
      ),
      note: previousNew ? undefined : t.noPrevious,
      trend: trend ? { kind: "columns", points: trend.daily } : undefined,
    },
    {
      id: "dues",
      label: t.dues,
      value: trend?.duesAll ?? 0,
      format: "taka",
      href: "/admin/members/growth?metric=dues&range=365",
      chips: chips(trend && trend.duesThisMonth > 0 && { label: t.thisMonth(formatTaka(trend.duesThisMonth, locale)), tone: "brand" }),
      note: trend ? t.duesYear(formatTaka(trend.duesYear, locale)) : undefined,
      trend: trend ? { kind: "columns", points: trend.monthlyDues } : undefined,
    },
  ];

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
      href: listHref(current ? off : next),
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
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-3xl tracking-tight text-ink-900">{t.title}</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-ink-600">{t.intro}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/members/growth" className={buttonVariants({ variant: "outline" })}>
            <TrendingUp aria-hidden="true" />
            {t.growthReport}
          </Link>
          <Link href="/admin/members/settings" className={buttonVariants({ variant: "outline" })}>
            <SlidersHorizontal aria-hidden="true" />
            {t.settings}
          </Link>
        </div>
      </div>

      <MemberStatCards stats={stats} locale={locale} open={t.openQueue} />

      {renewalCount > 0 && filters.standing !== "renewal" && (
        <Link
          href={listHref({ ...filters, standing: "renewal" })}
          className="group flex items-center gap-3 rounded-2xl border border-ink-200 bg-surface px-5 py-3.5 text-sm font-medium text-ink-800 shadow-xs transition-ui hover:border-brand-300"
        >
          <BellRing className="size-5 shrink-0 text-warning" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            {t.renewals}: <span className="tabular-nums">{number(renewalCount)}</span>
          </span>
          <ArrowRight className="size-4 shrink-0 text-ink-500 transition-ui group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      )}

      {queue ? (
        <ApplicantQueue items={queueItems} />
      ) : (
        <p className="mt-6 rounded-2xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {t.queueFailed}{" "}
          <Link href="/admin/members/payments" className="font-semibold underline">
            {t.queueOpen}
          </Link>
        </p>
      )}

      <Reveal className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section aria-labelledby="by-district" className={cn(panelClass, "overflow-hidden")}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-5 pt-5">
            <h2 id="by-district" className="text-xl text-ink-900">
              {t.byDistrict}
            </h2>
            {filters.district && (
              <Link href={listHref({ ...filters, district: "" })} className="text-sm font-medium text-brand-700 hover:underline">
                {t.allDistricts}
              </Link>
            )}
          </div>
          <p className="px-5 pt-1 text-sm text-ink-600">{t.byDistrictHint}</p>
          {districtRows.length === 0 ? (
            <p className="px-5 py-6 text-sm text-ink-500">{t.noDistricts}</p>
          ) : (
            <div className="mt-4 max-h-80 overflow-y-auto border-t border-ink-200">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-surface-sunken text-xs text-ink-600">
                  <tr>
                    <th scope="col" className="px-5 py-2 text-start font-medium">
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
                    <th scope="col" className="py-2 pe-5 ps-2 text-end font-medium">
                      {t.colPriority}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100 tabular-nums text-ink-700">
                  {districtRows.map((row) => {
                    const current = filters.district === row.id;
                    return (
                      <tr key={row.id} className={cn("transition-ui hover:bg-brand-50/50", current && "bg-brand-50")}>
                        <th scope="row" className="px-5 py-0 text-start font-normal">
                          <Link
                            href={listHref({ ...filters, district: row.id })}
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
                        <td className="pe-5 ps-2 text-end">{number(row.priority)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-labelledby="by-status" className={cn(panelClass, "self-start p-5")}>
          <h2 id="by-status" className="text-xl text-ink-900">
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
                className="mt-4 flex h-2.5 w-full gap-0.5"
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
                      href={listHref({ ...filters, standing: s.standing })}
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
      </Reveal>

      <Reveal>
        <section
          id="directory"
          aria-labelledby="directory-title"
          className={cn(panelClass, "@container scroll-mt-24 overflow-hidden")}
        >
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-5 pt-5">
            <div className="min-w-0">
              <h2 id="directory-title" className="text-xl text-ink-900">
                {t.directory}
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-ink-600">{t.directoryHint}</p>
            </div>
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

          {/* Keyed on the filters: the selects are uncontrolled, and without a
              remount a click in the district table or the status list would
              leave them showing the old values, which "Show" would then submit. */}
          <form
            key={query}
            action="/admin/members#directory"
            method="get"
            className="mt-4 grid grid-cols-2 gap-3 border-y border-ink-200 bg-surface-sunken/60 p-5 @2xl:grid-cols-3 @5xl:grid-cols-4"
          >
            <label className="col-span-2 text-sm font-medium text-ink-700 @2xl:col-span-3 @5xl:col-span-2">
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

          <nav aria-label={t.quick} className="flex flex-wrap items-center gap-2 px-5 pt-4">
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

          {/* Wraps rather than scrolls sideways: every status stays in view. */}
          <nav aria-label={t.tabsLabel} className="mt-4 flex flex-wrap gap-1.5 border-y border-ink-200 p-2">
            {tabs.map((tab) => {
              const current = filters.standing === tab.id;
              return (
                <Link
                  key={tab.id || "all"}
                  href={listHref({ ...filters, standing: tab.id as typeof filters.standing })}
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

          <p className="px-5 py-3 text-sm text-ink-600">
            {t.matching(number(rows.length), number(all.length))}
            {query && (
              <>
                {" · "}
                <Link href="/admin/members#directory" className="font-medium text-brand-700 hover:underline">
                  {t.clear}
                </Link>
              </>
            )}
          </p>

          {rows.length === 0 ? (
            <p className="border-t border-ink-100 px-5 py-12 text-center text-sm text-ink-500">{all.length ? t.empty : t.none}</p>
          ) : (
            <>
              <table className="hidden w-full border-t border-ink-100 text-sm @3xl:table">
                <thead className="bg-surface-sunken text-xs text-ink-600">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 text-start font-medium">{t.colMember}</th>
                    <th scope="col" className="hidden px-3 py-2.5 text-start font-medium @5xl:table-cell">{t.district}</th>
                    <th scope="col" className="hidden px-3 py-2.5 text-start font-medium @5xl:table-cell">{t.colWork}</th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">{t.standing}</th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">{t.colContact}</th>
                    <th scope="col" className="py-2.5 pe-4 ps-3 text-end font-medium">
                      <span className="sr-only">{t.colAction}</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                  {pageRows.map((m) => {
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
                                {hasIdCard(m) && (
                                  <>
                                    {" · "}
                                    <Link
                                      href={`/admin/members/${m.id}#card`}
                                      className="inline-flex min-h-6 items-center gap-1 font-medium text-brand-700 hover:underline"
                                    >
                                      <IdCard className="size-3.5" aria-hidden="true" />
                                      {t.idCard}
                                      <span className="sr-only"> — {m.full_name}</span>
                                    </Link>
                                  </>
                                )}
                                <span className="@5xl:hidden">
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
                        <td className="hidden px-3 py-3 text-ink-700 @5xl:table-cell">{district ?? "—"}</td>
                        <td className="hidden px-3 py-3 @5xl:table-cell">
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
                            review(m.pendingPaymentId, reviewClass)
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

              <ul className="divide-y divide-ink-100 border-t border-ink-100 @3xl:hidden">
                {pageRows.map((m) => {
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
                      {m.pendingPaymentId && review(m.pendingPaymentId, cn(reviewClass, "mx-4 mb-3"))}
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {lastPage > 1 && (
            <nav aria-label={t.pages} className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-200 px-5 py-3">
              <p className="text-sm text-ink-600">
                {t.showing(number((page - 1) * PAGE_SIZE + 1), number((page - 1) * PAGE_SIZE + pageRows.length), number(rows.length))}
              </p>
              <div className="flex items-center gap-1">
                {page > 1 ? (
                  <Link href={pageHref(page - 1)} aria-label={t.previous} className={pagerClass}>
                    <ChevronLeft className="size-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className={cn(pagerClass, "opacity-40")}>
                    <ChevronLeft className="size-4" aria-hidden="true" />
                  </span>
                )}
                {pageNumbers(page, lastPage).map((n, i) =>
                  n === null ? (
                    <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-ink-400">
                      …
                    </span>
                  ) : (
                    <Link
                      key={n}
                      href={pageHref(n)}
                      aria-label={t.page(number(n))}
                      aria-current={n === page ? "page" : undefined}
                      className={cn(pagerClass, n === page && "bg-brand-800 font-semibold text-white hover:bg-brand-800 hover:text-white")}
                    >
                      {number(n)}
                    </Link>
                  )
                )}
                {page < lastPage ? (
                  <Link href={pageHref(page + 1)} aria-label={t.next} className={pagerClass}>
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className={cn(pagerClass, "opacity-40")}>
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </span>
                )}
              </div>
            </nav>
          )}
        </section>
      </Reveal>
    </div>
  );
}
