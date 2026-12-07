import Link from "next/link";
import { BellRing, Download, FileSpreadsheet, Search, UserRound, Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  filterMembers,
  getAllMembers,
  memberQuery,
  needsRenewal,
  parseMemberFilters,
  type MemberListRow,
} from "@/lib/content/members";
import { getAdminLocale } from "@/lib/i18n/admin-server";
import {
  bloodGroups,
  districtLabel,
  memberInterests,
  sortedDistricts,
  standingLabels,
  type MemberStanding,
} from "@/lib/types/members";
import { cn } from "@/lib/utils";

const copy = {
  bn: {
    title: "সদস্য তালিকা",
    intro: "নিবন্ধিত সকল সদস্য। নাম, সদস্য নম্বর, ফোন বা ইমেইল দিয়ে খুঁজুন; জেলা, আগ্রহ ও সদস্যপদ অনুযায়ী ছাঁকুন।",
    total: "মোট",
    pending: "পেমেন্ট যাচাই বাকি",
    search: "খুঁজুন",
    searchPlaceholder: "নাম, সদস্য নম্বর, ফোন বা ইমেইল",
    standing: "সদস্যপদ",
    anyStanding: "সব",
    pendingOption: "পেমেন্ট যাচাই বাকি",
    renewalOption: "নবায়ন বাকি",
    renewals: "নবায়নের জন্য যোগাযোগ করুন (৩০ দিনে শেষ হবে বা সম্প্রতি শেষ হয়েছে)",
    endsOn: (d: string) => `মেয়াদ ${d}`,
    district: "জেলা",
    anyDistrict: "সব জেলা",
    interest: "আগ্রহ",
    anyInterest: "সব আগ্রহ",
    blood: "রক্ত",
    anyBlood: "সব",
    apply: "দেখান",
    clear: "মুছুন",
    csv: "CSV",
    excel: "Excel",
    shown: (n: string, total: string) => `${total} জনের মধ্যে ${n} জন`,
    empty: "এই ছাঁকনিতে কোনো সদস্য নেই।",
    none: "এখনো কেউ নিবন্ধন করেননি।",
    failed: "সদস্য তালিকা পড়া যায়নি। মাইগ্রেশন 0024 চালানো হয়েছে কি?",
    noId: "নম্বর নেই",
    joined: "নিবন্ধন",
    phone: "ফোন",
    name: "নাম",
  },
  en: {
    title: "Members",
    intro: "Everyone who has registered. Search by name, member ID, phone or email; filter by district, interest and membership.",
    total: "Total",
    pending: "Payments to check",
    search: "Search",
    searchPlaceholder: "Name, member ID, phone or email",
    standing: "Membership",
    anyStanding: "All",
    pendingOption: "Payment to check",
    renewalOption: "Renewal due",
    renewals: "Due a renewal call (ending within 30 days or recently lapsed)",
    endsOn: (d: string) => `Ends ${d}`,
    district: "District",
    anyDistrict: "All districts",
    interest: "Interest",
    anyInterest: "All interests",
    blood: "Blood",
    anyBlood: "All",
    apply: "Show",
    clear: "Clear",
    csv: "CSV",
    excel: "Excel",
    shown: (n: string, total: string) => `${n} of ${total}`,
    empty: "No members match these filters.",
    none: "Nobody has registered yet.",
    failed: "Could not read the members. Has migration 0024 been run?",
    noId: "No ID yet",
    joined: "Registered",
    phone: "Phone",
    name: "Name",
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
  const stats: { label: string; value: number; href: string; tone?: string }[] = [
    { label: t.total, value: all.length, href: "/admin/members" },
    ...(["active", "lifetime", "expired", "free"] as const).map((standing) => ({
      label: standingLabels[standing][locale],
      value: count((m) => m.standing === standing),
      href: `/admin/members?${memberQuery({ ...filters, standing })}`,
    })),
  ];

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

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-xl border border-ink-200 bg-surface px-4 py-3 shadow-xs transition-ui hover:border-brand-300"
          >
            <span className="block text-xs font-medium text-ink-500">{stat.label}</span>
            <span className="mt-0.5 block font-display text-2xl tabular-nums text-ink-900">{number(stat.value)}</span>
          </Link>
        ))}
      </div>

      <form
        action="/admin/members"
        method="get"
        className="grid grid-cols-2 gap-3 rounded-xl border border-ink-200 bg-surface p-4 shadow-xs lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))_auto] lg:items-end"
      >
        <label className="col-span-2 text-sm font-medium text-ink-700 lg:col-span-1">
          {t.search}
          <span className="relative mt-1.5 block">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
            <input name="q" defaultValue={filters.q} placeholder={t.searchPlaceholder} className={cn(fieldClass, "pl-9")} />
          </span>
        </label>
        <label className="text-sm font-medium text-ink-700">
          {t.standing}
          <select name="standing" defaultValue={filters.standing} className={cn(fieldClass, "mt-1.5")}>
            <option value="">{t.anyStanding}</option>
            {(["active", "lifetime", "expired", "free"] as const).map((s) => (
              <option key={s} value={s}>
                {standingLabels[s][locale]}
              </option>
            ))}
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
          </select>
        </label>
        <label className="text-sm font-medium text-ink-700">
          {t.interest}
          <select name="interest" defaultValue={filters.interest} className={cn(fieldClass, "mt-1.5")}>
            <option value="">{t.anyInterest}</option>
            {memberInterests.map((i) => (
              <option key={i.id} value={i.id}>
                {i[locale]}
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
        <button type="submit" className={buttonVariants({ className: "col-span-2 lg:col-span-1" })}>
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
          {rows.map((m) => (
            <li key={m.id}>
              <Link
                href={`/admin/members/${m.id}`}
                className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-3 transition-ui hover:bg-brand-50/50 sm:grid-cols-[2.75rem_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
              >
                <span className="relative row-span-2 size-11 overflow-hidden rounded-full bg-surface-sunken sm:row-span-1">
                  {m.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.photo_url} alt="" className="size-full object-cover" loading="lazy" />
                  ) : (
                    <UserRound className="absolute inset-0 m-auto size-5 text-ink-300" aria-hidden="true" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink-900">{m.full_name}</span>
                  <span className="block text-xs tabular-nums text-ink-500">{m.member_code ?? t.noId}</span>
                </span>
                <span className="hidden text-sm text-ink-600 sm:block">{districtLabel(m.district, locale) ?? "—"}</span>
                <span className="hidden text-sm tabular-nums text-ink-600 sm:block">{m.phone}</span>
                <span className="flex flex-col items-end gap-1">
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
          ))}
        </ul>
      )}
    </div>
  );
}
