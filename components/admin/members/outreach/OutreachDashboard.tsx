import Link from "next/link";
import { ChevronLeft, ChevronRight, FileDown, Moon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  filterMembers,
  memberQuery,
  parseMemberFilters,
  type MemberFilters,
  type MemberListRow,
} from "@/lib/content/members";
import type { AdminLocale } from "@/lib/i18n/admin";
import { formatDhakaDate } from "@/lib/i18n/membership";
import { dhakaToday } from "@/lib/members/growth";
import { districtLabel, standingLabels } from "@/lib/types/members";
import {
  isQuietHour,
  matchesContact,
  parseContactFilter,
  type ContactFilter,
  type ContactPurpose,
  type ContactSummary,
  type SavedSegment,
} from "@/lib/types/outreach";
import { cn } from "@/lib/utils";
import { MemberFilterForm } from "../MemberFilterForm";
import { OutreachWorklist, type OutreachPerson } from "./OutreachWorklist";
import { SavedSegments } from "./SavedSegments";

const copy = {
  bn: {
    title: "পুনঃযোগাযোগ",
    intro: "কাদের সঙ্গে কথা বলা দরকার তা বেছে নিন, WhatsApp বা ফোনে যোগাযোগ করুন, আর কী হলো তা লিখে রাখুন।",
    ready: "তৈরি তালিকা",
    presets: {
      followup: "আজ ফলো-আপ",
      renewal: "নবায়ন বাকি",
      lapsed: "মেয়াদ শেষ",
      new: "নতুন সদস্য",
      free: "কখনো ফি দেননি",
      priority: "অগ্রাধিকার",
      writers: "লেখক",
      never: "কখনো যোগাযোগ হয়নি",
    },
    filters: "নিজে ছাঁকুন",
    clear: "ছাঁকনি মুছুন",
    choose: "ওপর থেকে একটি তালিকা বেছে নিন, অথবা নিজে ছাঁকনি দিন।",
    count: (n: string) => `${n} জন`,
    showing: (from: string, to: string, total: string) => `${total} জনের মধ্যে ${from}–${to}`,
    skipped: (n: string) => `আরও ${n} জন যোগাযোগ চান না, তাই তালিকায় নেই।`,
    empty: "এই তালিকায় যোগাযোগ করার মতো কেউ নেই।",
    csv: "কল তালিকা CSV",
    quiet: "ঢাকায় এখন রাত ৯টা থেকে সকাল ৯টার মধ্যে। জরুরি না হলে সকালে যোগাযোগ করুন।",
    noHistory: "আগের যোগাযোগের তথ্য পড়া যায়নি, তাই কার সঙ্গে কবে কথা হয়েছে তা এখানে নেই। ডেটাবেসে মাইগ্রেশন 0035 চালানো হয়েছে কি না দেখুন।",
    noSegments: "সংরক্ষিত তালিকাগুলো পড়া যায়নি।",
    noId: "সদস্য নম্বর নেই",
    ends: (d: string) => `মেয়াদ শেষ ${d}`,
    ended: (d: string) => `মেয়াদ শেষ হয়েছে ${d}`,
    previous: "আগের পাতা",
    next: "পরের পাতা",
    page: (n: string, of: string) => `পাতা ${n} / ${of}`,
  },
  en: {
    title: "Re-contact",
    intro: "Pick who needs a word, reach them on WhatsApp or by phone, and note what came of it.",
    ready: "Ready lists",
    presets: {
      followup: "Follow up today",
      renewal: "Renewal due",
      lapsed: "Lapsed",
      new: "New members",
      free: "Never paid",
      priority: "Priority",
      writers: "Writers",
      never: "Never contacted",
    },
    filters: "Filter it yourself",
    clear: "Clear filters",
    choose: "Pick a list above, or set filters of your own.",
    count: (n: string) => `${n} ${n === "1" ? "person" : "people"}`,
    showing: (from: string, to: string, total: string) => `${from}–${to} of ${total}`,
    skipped: (n: string) => `${n} more asked not to be contacted and are left out.`,
    empty: "Nobody to contact in this list.",
    csv: "Call list CSV",
    quiet: "It is between 9 pm and 9 am in Dhaka. Unless it is urgent, wait for the morning.",
    noHistory:
      "Past contacts could not be read, so who was reached and when is missing here. Check that migration 0035 has been run on the database.",
    noSegments: "The saved lists could not be read.",
    noId: "No member ID",
    ends: (d: string) => `Ends ${d}`,
    ended: (d: string) => `Ended ${d}`,
    previous: "Previous page",
    next: "Next page",
    page: (n: string, of: string) => `Page ${n} of ${of}`,
  },
};

const PAGE_SIZE = 25;
const panelClass = "rounded-2xl border border-ink-200 bg-surface shadow-xs";

type PresetId = keyof (typeof copy)["bn"]["presets"];
const presets: { id: PresetId; query: string }[] = [
  { id: "followup", query: "contact=followup" },
  { id: "renewal", query: "standing=renewal" },
  { id: "lapsed", query: "standing=expired" },
  { id: "new", query: "segment=new" },
  { id: "free", query: "standing=free" },
  { id: "priority", query: "segment=priority" },
  { id: "writers", query: "role=writer" },
  { id: "never", query: "contact=never" },
];

/** What a list is most likely about, so the right message is already in the box. */
function purposeOf(filters: MemberFilters): ContactPurpose {
  if (filters.standing === "renewal" || filters.standing === "expired") return "renewal";
  if (filters.role === "writer") return "writing";
  if (filters.segment === "new") return "welcome";
  if (filters.standing === "free") return "upgrade";
  return "other";
}

/** Most pressing first: the oldest follow-up, the soonest expiry, the latest lapse. Otherwise newest member first. */
function order(rows: MemberListRow[], filters: MemberFilters, contact: ContactFilter, contacts: Map<string, ContactSummary> | null) {
  const by = (key: (m: MemberListRow) => string, flip = 1) => [...rows].sort((a, b) => flip * key(a).localeCompare(key(b)));
  if (contact === "followup") return by((m) => contacts?.get(m.id)?.follow_up_on ?? "");
  if (filters.standing === "renewal") return by((m) => m.expires_at ?? "");
  if (filters.standing === "expired") return by((m) => m.expires_at ?? "", -1);
  return rows;
}

/** The re-contact page as it is drawn; the page reads the data and hands it over. */
export function OutreachDashboard({
  locale,
  filters,
  contact,
  requestedPage,
  members,
  contacts,
  segments,
  now,
}: {
  locale: AdminLocale;
  filters: MemberFilters;
  contact: ContactFilter;
  requestedPage: number;
  members: MemberListRow[];
  /** Each member's last contact, or null when that read failed. */
  contacts: Map<string, ContactSummary> | null;
  segments: SavedSegment[] | null;
  now: number;
}) {
  const t = copy[locale];
  const tag = locale === "bn" ? "bn-BD" : "en-GB";
  const number = (n: number) => n.toLocaleString(tag);
  const today = dhakaToday();

  const reachable = members.filter((m) => !m.do_not_contact);
  const matching = (from: MemberListRow[], f: MemberFilters, c: ContactFilter) =>
    filterMembers(from, f).filter((m) => matchesContact(c, contacts?.get(m.id), today, now));

  const query = memberQuery(filters, { contact });
  // A list built on contact history can't be answered without it: nobody is
  // shown rather than everybody.
  const blind = Boolean(contact) && !contacts;
  const all = query && !blind ? order(matching(reachable, filters, contact), filters, contact, contacts) : [];
  const skipped = query && !blind ? matching(members, filters, contact).length - all.length : 0;
  const lastPage = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const page = Number.isInteger(requestedPage) ? Math.min(Math.max(requestedPage, 1), lastPage) : 1;
  const href = (n: number) => `/admin/members/outreach?${memberQuery(filters, { contact, ...(n > 1 && { page: String(n) }) })}#people`;

  const people: OutreachPerson[] = all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((m) => {
    const last = contacts?.get(m.id);
    return {
      id: m.id,
      full_name: m.full_name,
      name: (locale === "en" && m.full_name_en) || m.full_name,
      phone: m.phone,
      plan: m.plan,
      expires_at: m.expires_at,
      standing: m.standing,
      standingLabel: standingLabels[m.standing][locale],
      meta: [
        m.member_code ?? t.noId,
        m.phone,
        districtLabel(m.district, locale),
        m.plan === "general" && m.expires_at
          ? (m.standing === "expired" ? t.ended : t.ends)(formatDhakaDate(m.expires_at, locale))
          : null,
      ]
        .filter(Boolean)
        .join(" · "),
      contact: last
        ? { last_at: last.last_at, channel: last.channel, outcome: last.outcome, follow_up_on: last.follow_up_on, week: last.week }
        : null,
    };
  });

  const ready = presets
    .filter((p) => contacts || !p.query.startsWith("contact="))
    .map((p) => {
      const params = Object.fromEntries(new URLSearchParams(p.query));
      return {
        ...p,
        current: p.query === query,
        total: matching(reachable, parseMemberFilters(params), parseContactFilter(params.contact)).length,
      };
    });
  const custom = Boolean(query) && !ready.some((p) => p.current) && !segments?.some((s) => s.query === query);

  return (
    <div className="@container mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="text-3xl tracking-tight text-ink-900">{t.title}</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-ink-600">{t.intro}</p>
      </div>

      {!contacts && <p className="rounded-2xl bg-danger-soft px-5 py-4 text-sm text-danger">{t.noHistory}</p>}
      {isQuietHour(now) && (
        <p className="flex items-center gap-3 rounded-2xl border border-warning-line bg-warning-soft px-5 py-3.5 text-sm text-ink-900">
          <Moon className="size-5 shrink-0 text-warning" aria-hidden="true" />
          {t.quiet}
        </p>
      )}

      <section aria-labelledby="ready" className={cn(panelClass, "space-y-5 p-5")}>
        <div>
          <h2 id="ready" className="text-xl text-ink-900">
            {t.ready}
          </h2>
          <nav aria-labelledby="ready" className="mt-3 grid grid-cols-2 gap-2 @2xl:grid-cols-4">
            {ready.map((p) => (
              <Link
                key={p.id}
                href={`/admin/members/outreach?${p.query}`}
                aria-current={p.current ? "page" : undefined}
                className={cn(
                  "flex min-h-14 items-center justify-between gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-ui",
                  p.current
                    ? "border-brand-800 bg-brand-800 text-white"
                    : "border-ink-200 bg-surface text-ink-800 hover:border-brand-300 hover:bg-brand-50"
                )}
              >
                <span className="min-w-0">{t.presets[p.id]}</span>
                <span className={cn("font-display text-xl tabular-nums", p.current ? "text-white" : p.total ? "text-brand-800" : "text-ink-500")}>
                  {number(p.total)}
                </span>
              </Link>
            ))}
          </nav>
        </div>
        {segments ? (
          <SavedSegments segments={segments} query={query} canSave={custom} />
        ) : (
          <p className="text-sm text-danger">{t.noSegments}</p>
        )}
        <details className="group border-t border-ink-200 pt-3" open={custom}>
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold text-brand-700 hover:text-brand-800">
            {t.filters}
          </summary>
          <MemberFilterForm
            locale={locale}
            filters={filters}
            contact={contacts ? contact : undefined}
            action="/admin/members/outreach#people"
            className="mt-3"
          />
          {query && (
            <Link href="/admin/members/outreach" className={buttonVariants({ variant: "ghost", className: "mt-2" })}>
              {t.clear}
            </Link>
          )}
        </details>
      </section>

      <section id="people" className={cn(panelClass, "scroll-mt-24 overflow-hidden")}>
        {!query || blind || all.length === 0 ? (
          <div className="px-5 py-12 text-center text-sm text-ink-600">
            <p>{query ? t.empty : t.choose}</p>
            {skipped > 0 && <p className="mt-1">{t.skipped(number(skipped))}</p>}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-200 px-5 py-4">
              <div>
                <h2 className="text-xl text-ink-900">{t.count(number(all.length))}</h2>
                {skipped > 0 && <p className="text-sm text-ink-600">{t.skipped(number(skipped))}</p>}
              </div>
              <a href={`/admin/members/export?${memberQuery(filters, { contact, list: "calls" })}`} className={cn(buttonVariants({ variant: "outline" }))}>
                <FileDown aria-hidden="true" />
                {t.csv}
              </a>
            </div>
            <OutreachWorklist key={query} people={people} purpose={purposeOf(filters)} now={now} />
            {lastPage > 1 && (
              <nav className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-200 px-5 py-3" aria-label={t.page(number(page), number(lastPage))}>
                <p className="text-sm tabular-nums text-ink-600">
                  {t.showing(number((page - 1) * PAGE_SIZE + 1), number(Math.min(page * PAGE_SIZE, all.length)), number(all.length))}
                </p>
                <span className="flex gap-2">
                  {page > 1 && (
                    <Link href={href(page - 1)} className={cn(buttonVariants({ variant: "outline" }))}>
                      <ChevronLeft aria-hidden="true" />
                      {t.previous}
                    </Link>
                  )}
                  {page < lastPage && (
                    <Link href={href(page + 1)} className={cn(buttonVariants({ variant: "outline" }))}>
                      {t.next}
                      <ChevronRight aria-hidden="true" />
                    </Link>
                  )}
                </span>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  );
}
