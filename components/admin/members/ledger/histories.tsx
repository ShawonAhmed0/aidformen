import { CalendarClock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { AdminLocale } from "@/lib/i18n/admin";
import { formatDhakaDate, formatTaka } from "@/lib/i18n/membership";
import { planLabels, type MemberPlan } from "@/lib/types/members";
import {
  channelLabels,
  outcomeLabels,
  purposeLabels,
  type AuditEntry,
  type ContactEntry,
  type ContactOutcome,
} from "@/lib/types/outreach";

const copy = {
  bn: {
    noContacts: "এখনো কোনো যোগাযোগ লেখা হয়নি।",
    contactsFailed: "যোগাযোগের লগ পড়া যায়নি।",
    noChanges: "কোনো পরিবর্তন লেখা নেই।",
    changesFailed: "পরিবর্তনের লগ পড়া যায়নি।",
    followUp: (d: string) => `ফলো-আপ ${d}`,
    database: "ডেটাবেস থেকে",
    plan: "সদস্যপদ",
    expires: "মেয়াদ",
    designation: "পদবি",
    optOut: "যোগাযোগ বন্ধ রাখা হয়েছে",
    optIn: "আবার যোগাযোগ করা যাবে",
    reissued: "কার্ডে নতুন QR দেওয়া হয়েছে",
    approved: (amount: string) => `${amount} পেমেন্ট গৃহীত`,
    rejected: (amount: string) => `${amount} পেমেন্ট ফেরত`,
    removed: "সদস্য মুছে ফেলা হয়েছে",
  },
  en: {
    noContacts: "No contact logged yet.",
    contactsFailed: "Could not read the contact log.",
    noChanges: "No changes on record.",
    changesFailed: "Could not read the change log.",
    followUp: (d: string) => `Follow up ${d}`,
    database: "In the database",
    plan: "Membership",
    expires: "Valid until",
    designation: "Designation",
    optOut: "Contact switched off",
    optIn: "May be contacted again",
    reissued: "New QR given for the card",
    approved: (amount: string) => `${amount} payment accepted`,
    rejected: (amount: string) => `${amount} payment returned`,
    removed: "Member removed",
  },
};

export const outcomeTone: Record<ContactOutcome, "success" | "warning" | "danger" | "neutral" | "brand"> = {
  messaged: "brand",
  reached: "success",
  will_pay: "success",
  call_back: "warning",
  no_answer: "neutral",
  declined: "danger",
  wrong_number: "danger",
};

/** A YYYY-MM-DD day in the admin's words. */
export function dayLabel(day: string, locale: AdminLocale) {
  return new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${day}T00:00:00Z`)
  );
}

const stamp = (iso: string, locale: AdminLocale) =>
  new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Dhaka",
  }).format(new Date(iso));

const empty = "text-sm text-ink-600";
const failed = "rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger";

export function ContactHistory({ contacts, locale }: { contacts: ContactEntry[] | null; locale: AdminLocale }) {
  const t = copy[locale];
  if (!contacts) return <p className={failed}>{t.contactsFailed}</p>;
  if (!contacts.length) return <p className={empty}>{t.noContacts}</p>;
  return (
    <ol className="divide-y divide-ink-100">
      {contacts.map((c) => (
        <li key={c.id} className="space-y-1 py-3 first:pt-0 last:pb-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-medium text-ink-900">{channelLabels[c.channel][locale]}</span>
            <Badge tone={outcomeTone[c.outcome]} size="sm">
              {outcomeLabels[c.outcome][locale]}
            </Badge>
            {c.follow_up_on && (
              <Badge tone="neutral" size="sm">
                <CalendarClock aria-hidden="true" />
                {t.followUp(dayLabel(c.follow_up_on, locale))}
              </Badge>
            )}
          </div>
          {c.note && <p className="text-sm whitespace-pre-line text-ink-800">{c.note}</p>}
          <p className="text-xs text-ink-600">
            {[purposeLabels[c.purpose][locale], stamp(c.created_at, locale), c.staff].filter(Boolean).join(" · ")}
          </p>
        </li>
      ))}
    </ol>
  );
}

/** One logged change as short lines of text. */
function changeLines(entry: AuditEntry, locale: AdminLocale): string[] {
  const t = copy[locale];
  const c = entry.changes;
  if (entry.action === "removed") return [t.removed];
  if (entry.action === "payment_approved") return [t.approved(formatTaka(c.amount ?? 0, locale))];
  if (entry.action === "payment_rejected") return [t.rejected(formatTaka(c.amount ?? 0, locale))];
  const date = (iso: string | null) => (iso ? formatDhakaDate(iso, locale) : "—");
  const lines: string[] = [];
  if (Array.isArray(c.plan)) lines.push(`${t.plan}: ${c.plan.map((p) => planLabels[p as MemberPlan]?.[locale] ?? p).join(" → ")}`);
  if (c.expires_at) lines.push(`${t.expires}: ${date(c.expires_at[0])} → ${date(c.expires_at[1])}`);
  if (c.designation) lines.push(`${t.designation}: ${c.designation.map((d) => d ?? "—").join(" → ")}`);
  if (c.do_not_contact) lines.push(c.do_not_contact[1] ? t.optOut : t.optIn);
  if (c.card_reissued) lines.push(t.reissued);
  return lines;
}

export function ChangeHistory({ changes, locale }: { changes: AuditEntry[] | null; locale: AdminLocale }) {
  const t = copy[locale];
  if (!changes) return <p className={failed}>{t.changesFailed}</p>;
  if (!changes.length) return <p className={empty}>{t.noChanges}</p>;
  return (
    <ol className="divide-y divide-ink-100">
      {changes.map((entry) => (
        <li key={entry.id} className="py-2.5 first:pt-0 last:pb-0">
          {changeLines(entry, locale).map((line) => (
            <p key={line} className="text-sm text-ink-900">
              {line}
            </p>
          ))}
          <p className="text-xs text-ink-600">
            {stamp(entry.created_at, locale)} · {entry.staff ?? t.database}
          </p>
        </li>
      ))}
    </ol>
  );
}
