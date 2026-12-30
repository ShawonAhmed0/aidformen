import { Search } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { memberQuery, memberSegments, NO_DISTRICT, type MemberFilters } from "@/lib/content/members";
import type { AdminLocale } from "@/lib/i18n/admin";
import {
  bloodGroups,
  memberRoles,
  memberTagLabels,
  NEW_MEMBER_DAYS,
  professions,
  sortedDistricts,
  standingLabels,
} from "@/lib/types/members";
import { contactFilters, type ContactFilter } from "@/lib/types/outreach";
import { cn } from "@/lib/utils";

const copy = {
  bn: {
    search: "খুঁজুন",
    searchPlaceholder: "নাম, সদস্য নম্বর, ফোন বা ইমেইল",
    standing: "সদস্যপদ",
    anyStanding: "সব",
    paid: "ফি পরিশোধিত (সক্রিয় ও আজীবন)",
    pending: "পেমেন্ট যাচাই বাকি",
    renewal: "নবায়ন বাকি",
    district: "জেলা",
    anyDistrict: "সব জেলা",
    noDistrict: "জেলা দেওয়া নেই",
    profession: "পেশা",
    anyProfession: "সব পেশা",
    role: "যুক্ত হতে চান",
    anyRole: "যেকোনো",
    segment: "তালিকা",
    anySegment: "সবাই",
    newSegment: `নতুন (গত ${NEW_MEMBER_DAYS.toLocaleString("bn-BD")} দিনে)`,
    blood: "রক্ত",
    anyBlood: "সব",
    contact: "শেষ যোগাযোগ",
    anyContact: "যেকোনো সময়",
    contacts: { followup: "ফলো-আপের দিন এসেছে", never: "কখনো হয়নি", "30d": "৩০ দিনে হয়নি" },
    apply: "দেখান",
  },
  en: {
    search: "Search",
    searchPlaceholder: "Name, member ID, phone or email",
    standing: "Membership",
    anyStanding: "All",
    paid: "Paid (active and lifetime)",
    pending: "Payment to check",
    renewal: "Renewal due",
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
    contact: "Last contact",
    anyContact: "Any time",
    contacts: { followup: "Follow-up is due", never: "Never contacted", "30d": "Not in 30 days" },
    apply: "Show",
  },
};

const fieldClass =
  "h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground outline-none transition-ui hover:border-ink-400 focus:border-brand-600";

/**
 * The member filters as a plain GET form, for the directory and the
 * re-contact page. `contact` adds the last-contact filter, which only the
 * latter can answer. Its columns follow the nearest @container.
 */
export function MemberFilterForm({
  locale,
  filters,
  contact,
  action,
  className,
}: {
  locale: AdminLocale;
  filters: MemberFilters;
  contact?: ContactFilter;
  action: string;
  className?: string;
}) {
  const t = copy[locale];
  return (
    // Keyed on the filters: the selects are uncontrolled, and without a
    // remount a click on a filter link elsewhere on the page would leave them
    // showing the old values, which "Show" would then submit.
    <form
      key={memberQuery(filters, { contact: contact ?? "" })}
      action={action}
      method="get"
      className={cn("grid grid-cols-2 gap-3 @2xl:grid-cols-3 @5xl:grid-cols-4", className)}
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
              {segment === "new" ? t.newSegment : memberTagLabels[segment][locale]}
            </option>
          ))}
        </select>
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
          <option value="paid">{t.paid}</option>
          <option value="pending">{t.pending}</option>
          <option value="renewal">{t.renewal}</option>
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
      {contact !== undefined && (
        <label className="text-sm font-medium text-ink-700">
          {t.contact}
          <select name="contact" defaultValue={contact} className={cn(fieldClass, "mt-1.5")}>
            <option value="">{t.anyContact}</option>
            {contactFilters.map((c) => (
              <option key={c} value={c}>
                {t.contacts[c]}
              </option>
            ))}
          </select>
        </label>
      )}
      <button type="submit" className={buttonVariants({ className: "self-end" })}>
        {t.apply}
      </button>
    </form>
  );
}
