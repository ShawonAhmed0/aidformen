import Link from "next/link";
import { BellRing, Download, FileSpreadsheet, Search, UserRound, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  filterMembers,
  getAllMembers,
  memberQuery,
  memberSegments,
  needsRenewal,
  NO_DISTRICT,
  parseMemberFilters,
  type MemberListRow,
  type MemberSegment,
} from "@/lib/content/members";
import { getAdminLocale } from "@/lib/i18n/admin-server";
import {
  bloodGroups,
  districtLabel,
  memberRoles,
  memberTagLabels,
  NEW_MEMBER_DAYS,
  professionLabel,
  professions,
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

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, locale] = await Promise.all([searchParams, getAdminLocale()]);
  const t = copy[locale];
  const filters = parseMemberFilters(params);
  const result = await getAllMembers();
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
  const kpis = [
    { label: t.total, value: all.length, href: "/admin/members" },
    { label: t.newMembers, value: count((m) => m.isNew), href: "/admin/members?segment=new" },
    { label: t.paid, value: count(isPaid), href: "/admin/members?standing=paid" },
    { label: t.priority, value: count((m) => m.tags.includes("priority")), href: "/admin/members?segment=priority" },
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

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl tracking-tight text-ink-900">{t.title}</h1>
        <p className="mt-1.5 text-sm text-ink-500">{t.intro}</p>
      </div>

      {pendingCount > 0 && (
        <Link
          href="/admin/members/payments"
          className="flex items-center gap-3 rounded-xl border border-warning-line bg-warning-soft px-4 py-3 text-sm font-medium text-warning transition-ui hover:brightness-95"
        >
          <Wallet className="size-5" aria-hidden="true" />
          {t.pending}: {number(pendingCount)}
        </Link>
      )}

      {renewalCount > 0 && filters.standing !== "renewal" && (
        <Link
          href={`/admin/members?${memberQuery({ ...filters, standing: "renewal" })}`}
          className="flex items-center gap-3 rounded-xl border border-ink-200 bg-surface px-4 py-3 text-sm font-medium text-ink-800 transition-ui hover:border-brand-300"
        >
          <BellRing className="size-5 text-warning" aria-hidden="true" />
          {t.renewals}: {number(renewalCount)}
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <Link
            key={kpi.label}
            href={kpi.href}
            className="rounded-xl border border-ink-200 bg-surface px-4 py-3 shadow-xs transition-ui hover:border-brand-300"
          >
            <span className="block text-xs font-medium text-ink-500">{kpi.label}</span>
            <span className="mt-0.5 block font-display text-2xl text-ink-900">{number(kpi.value)}</span>
          </Link>
        ))}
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

      <div className="flex flex-wrap items-center justify-between gap-3">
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
        <p className="rounded-xl border border-dashed border-ink-300 bg-surface px-4 py-10 text-center text-sm text-ink-500">
          {all.length ? t.empty : t.none}
        </p>
      ) : (
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-200 bg-surface shadow-xs">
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
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
