"use client";

import { useEffect, useState } from "react";
import { CalendarClock, CircleCheck, MessageCircle, PenLine, Phone, RotateCcw, TriangleAlert } from "lucide-react";

import { useAdminLocale } from "@/components/admin/AdminLocale";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import type { MemberPlan, MemberStanding } from "@/lib/types/members";
import {
  channelLabels,
  contactPurposes,
  fillMessage,
  messageTemplates,
  outcomeLabels,
  purposeLabels,
  WEEKLY_CONTACT_LIMIT,
  whatsappLink,
  type ContactChannel,
  type ContactPurpose,
  type ContactSummary,
} from "@/lib/types/outreach";
import { cn } from "@/lib/utils";
import { CONTACT_EVENT, ContactLogForm, type LoggedContact } from "../ledger/ContactLogForm";
import { dayLabel, outcomeTone } from "../ledger/histories";
import { LedgerLink } from "../ledger/LedgerLink";

export type OutreachPerson = {
  id: string;
  full_name: string;
  /** As this admin reads it; the message uses full_name. */
  name: string;
  phone: string;
  plan: MemberPlan;
  expires_at: string | null;
  standing: MemberStanding;
  standingLabel: string;
  /** Member ID, district, and when the membership ends or ended. */
  meta: string;
  contact: Omit<ContactSummary, "member_id"> | null;
};

const copy = {
  bn: {
    message: "বার্তা",
    messageHint: "WhatsApp-এ চাপলে বার্তাটি লেখা অবস্থায় খোলে, পাঠাতে হয় নিজে। {নাম} ও {মেয়াদ} প্রত্যেকের জন্য আলাদা বসে।",
    purpose: "কী নিয়ে",
    reset: "মূল লেখায় ফিরুন",
    preview: (name: string) => `${name} যা পাবেন`,
    noExpiry: "এই সদস্যের মেয়াদ নেই, তাই বার্তা ছাড়া খুলবে",
    call: "কল",
    callName: (name: string) => `${name}-কে কল করুন`,
    whatsapp: "WhatsApp",
    whatsappName: (name: string) => `${name}-কে WhatsApp করুন`,
    log: "লিখুন",
    logName: (name: string) => `${name}-এর সঙ্গে যোগাযোগ লিখুন`,
    never: "আগে যোগাযোগ হয়নি",
    last: (when: string, how: string) => `শেষ যোগাযোগ ${when}, ${how}`,
    today: "আজ",
    yesterday: "গতকাল",
    ago: (n: string) => `${n} দিন আগে`,
    followUp: (d: string) => `ফলো-আপ ${d}`,
    week: (n: string) => `৭ দিনে ${n} বার যোগাযোগ হয়েছে`,
    saved: "লেখা হয়েছে",
  },
  en: {
    message: "Message",
    messageHint:
      "The WhatsApp button opens a chat with this typed in; you press send. {নাম} (name) and {মেয়াদ} (expiry) are filled in for each person. Members get it in Bengali.",
    purpose: "About",
    reset: "Back to the original",
    preview: (name: string) => `What ${name} gets`,
    noExpiry: "No expiry on record, so it opens without the message",
    call: "Call",
    callName: (name: string) => `Call ${name}`,
    whatsapp: "WhatsApp",
    whatsappName: (name: string) => `WhatsApp ${name}`,
    log: "Log",
    logName: (name: string) => `Log a contact with ${name}`,
    never: "Not contacted before",
    last: (when: string, how: string) => `Last contact ${when}, ${how}`,
    today: "today",
    yesterday: "yesterday",
    ago: (n: string) => `${n} days ago`,
    followUp: (d: string) => `Follow up ${d}`,
    week: (n: string) => `Contacted ${n} times in 7 days`,
    saved: "Logged",
  },
};

const standingTone = { active: "success", lifetime: "brand", expired: "warning", free: "neutral" } as const;

/** Edited messages, kept while moving between pages of the list: each page is mounted afresh. */
const drafts = new Map<ContactPurpose, string>();

/** The people to contact, each with a message ready and a form for what came of it. */
export function OutreachWorklist({ people, purpose: startPurpose, now }: { people: OutreachPerson[]; purpose: ContactPurpose; now: number }) {
  const locale = useAdminLocale();
  const t = copy[locale];
  const [purpose, setPurpose] = useState(startPurpose);
  const [template, setTemplate] = useState(() => drafts.get(startPurpose) ?? messageTemplates[startPurpose]);
  const [logging, setLogging] = useState<{ id: string; channel: ContactChannel } | null>(null);
  const [logged, setLogged] = useState<Record<string, LoggedContact[]>>({});

  // Also hears a contact logged in the ledger drawer over this page.
  useEffect(() => {
    const onLogged = (event: Event) => {
      const contact = (event as CustomEvent<LoggedContact>).detail;
      setLogged((before) => ({ ...before, [contact.member_id]: [...(before[contact.member_id] ?? []), contact] }));
    };
    window.addEventListener(CONTACT_EVENT, onLogged);
    return () => window.removeEventListener(CONTACT_EVENT, onLogged);
  }, []);

  const number = (n: number) => n.toLocaleString(locale === "bn" ? "bn-BD" : "en-GB");
  const choose = (next: ContactPurpose) => {
    setPurpose(next);
    setTemplate(drafts.get(next) ?? messageTemplates[next]);
  };
  const edit = (text: string) => {
    setTemplate(text);
    if (text === messageTemplates[purpose]) drafts.delete(purpose);
    else drafts.set(purpose, text);
  };
  const when = (iso: string) => {
    const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
    return days < 1 ? t.today : days === 1 ? t.yesterday : t.ago(number(days));
  };

  const sample = people.find((p) => fillMessage(template, p, now)) ?? null;

  return (
    <>
      <div className="grid gap-4 border-b border-ink-200 bg-surface-sunken/60 p-5 @3xl:grid-cols-2">
        <div>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <label className="min-w-48 flex-1 text-sm font-medium text-ink-700">
              {t.purpose}
              <select
                value={purpose}
                onChange={(event) => choose(event.target.value as ContactPurpose)}
                className="mt-1.5 h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground outline-none transition-ui hover:border-ink-400 focus:border-brand-600"
              >
                {contactPurposes.map((p) => (
                  <option key={p} value={p}>
                    {purposeLabels[p][locale]}
                  </option>
                ))}
              </select>
            </label>
            {template !== messageTemplates[purpose] && (
              <Button type="button" variant="ghost" onClick={() => edit(messageTemplates[purpose])}>
                <RotateCcw aria-hidden="true" />
                {t.reset}
              </Button>
            )}
          </div>
          <label className="mt-3 block text-sm font-medium text-ink-700">
            {t.message}
            <textarea
              lang="bn"
              rows={5}
              value={template}
              maxLength={1000}
              onChange={(event) => edit(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground outline-none transition-ui hover:border-ink-400 focus:border-brand-600"
            />
          </label>
          <p className="mt-1 text-xs text-ink-600">{t.messageHint}</p>
        </div>
        {sample && (
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink-700">{t.preview(sample.name)}</p>
            <p
              lang="bn"
              className="mt-1.5 rounded-xl rounded-tl-sm border border-success-line bg-success-soft px-4 py-3 text-sm break-words whitespace-pre-line text-ink-900"
            >
              {fillMessage(template, sample, now)}
            </p>
          </div>
        )}
      </div>

      <ul className="divide-y divide-ink-100">
        {people.map((p) => {
          const fresh = logged[p.id];
          const contact = fresh
            ? { ...fresh[fresh.length - 1], week: (p.contact?.week ?? 0) + fresh.length }
            : p.contact;
          const message = fillMessage(template, p, now);
          const open = logging?.id === p.id ? logging : null;
          return (
            <li key={p.id} className="px-5 py-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <div className="min-w-56 flex-1 space-y-1">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <LedgerLink memberId={p.id} className="font-medium text-ink-900 hover:text-brand-700 hover:underline">
                      {p.name}
                    </LedgerLink>
                    <Badge tone={standingTone[p.standing]} size="sm">
                      {p.standingLabel}
                    </Badge>
                    {fresh && (
                      <Badge tone="success" size="sm">
                        <CircleCheck aria-hidden="true" />
                        {t.saved}
                      </Badge>
                    )}
                  </p>
                  <p className="text-sm text-ink-600">{p.meta}</p>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-600">
                    {contact ? (
                      <>
                        {t.last(when(contact.last_at), channelLabels[contact.channel][locale])}
                        <Badge tone={outcomeTone[contact.outcome]} size="sm">
                          {outcomeLabels[contact.outcome][locale]}
                        </Badge>
                        {contact.follow_up_on && (
                          <Badge tone="warning" size="sm">
                            <CalendarClock aria-hidden="true" />
                            {t.followUp(dayLabel(contact.follow_up_on, locale))}
                          </Badge>
                        )}
                        {contact.week >= WEEKLY_CONTACT_LIMIT && (
                          <Badge tone="danger" size="sm">
                            <TriangleAlert aria-hidden="true" />
                            {t.week(number(contact.week))}
                          </Badge>
                        )}
                      </>
                    ) : (
                      t.never
                    )}
                  </p>
                  {!message && <p className="text-xs text-ink-600">{t.noExpiry}</p>}
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={whatsappLink(p.phone, message)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={t.whatsappName(p.name)}
                    onClick={() => setLogging({ id: p.id, channel: "whatsapp" })}
                    className={buttonVariants()}
                  >
                    <MessageCircle aria-hidden="true" />
                    {t.whatsapp}
                  </a>
                  <a
                    href={`tel:${p.phone}`}
                    aria-label={t.callName(p.name)}
                    onClick={() => setLogging({ id: p.id, channel: "call" })}
                    className={cn(buttonVariants({ variant: "outline" }))}
                  >
                    <Phone aria-hidden="true" />
                    {t.call}
                  </a>
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label={t.logName(p.name)}
                    aria-expanded={Boolean(open)}
                    onClick={() => setLogging(open ? null : { id: p.id, channel: "call" })}
                  >
                    <PenLine aria-hidden="true" />
                    {t.log}
                  </Button>
                </div>
              </div>
              {open && (
                <div className="mt-4 max-w-2xl">
                  <ContactLogForm
                    key={open.channel}
                    memberId={p.id}
                    channel={open.channel}
                    purpose={purpose}
                    onSaved={() => setLogging(null)}
                    onCancel={() => setLogging(null)}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
