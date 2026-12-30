"use client";

import { useId, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";

import { useAdminLocale } from "@/components/admin/AdminLocale";
import { Button } from "@/components/ui/button";
import { logMemberContact } from "@/lib/actions/outreach";
import { addDays, dhakaToday } from "@/lib/members/growth";
import {
  channelLabels,
  contactChannels,
  contactOutcomes,
  contactPurposes,
  NOTE_MAX,
  outcomeLabels,
  purposeLabels,
  type ContactChannel,
  type ContactOutcome,
  type ContactPurpose,
  type ContactSummary,
} from "@/lib/types/outreach";
import { cn } from "@/lib/utils";

/** Told to the page when a contact is saved, so a list row follows one logged in the drawer. */
export const CONTACT_EVENT = "aidformen:contact-logged";
export type LoggedContact = Pick<ContactSummary, "member_id" | "last_at" | "channel" | "outcome" | "follow_up_on">;

const copy = {
  bn: {
    channel: "কীভাবে",
    purpose: "কী নিয়ে",
    outcome: "কী হলো?",
    followUp: "আবার যোগাযোগ করবেন",
    none: "দরকার নেই",
    tomorrow: "কাল",
    days: (n: string) => `${n} দিন পর`,
    otherDay: "অন্য দিন",
    note: "নোট (ঐচ্ছিক)",
    noteHint: "শুধু অ্যাডমিনরা দেখেন। সংরক্ষণের পর বদলানো যায় না।",
    save: "সংরক্ষণ করুন",
    cancel: "বাদ দিন",
    pick: "কী হলো তা বেছে নিন।",
  },
  en: {
    channel: "How",
    purpose: "About",
    outcome: "What happened?",
    followUp: "Contact again",
    none: "Not needed",
    tomorrow: "Tomorrow",
    days: (n: string) => `In ${n} days`,
    otherDay: "Another day",
    note: "Note (optional)",
    noteHint: "Only admins see it. It can't be changed once saved.",
    save: "Save",
    cancel: "Cancel",
    pick: "Choose what happened.",
  },
};

const fieldClass =
  "h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground outline-none transition-ui hover:border-ink-400 focus:border-brand-600";

const chipClass =
  "inline-flex h-11 cursor-pointer items-center rounded-full border border-ink-200 bg-surface px-3.5 text-sm font-medium text-ink-700 transition-ui hover:border-brand-300 has-checked:border-brand-800 has-checked:bg-brand-800 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600";

const spoken = (channel: ContactChannel) => channel === "call" || channel === "in_person";

/** What came of a call or message. Opened after the phone or WhatsApp was: the site can't see either. */
export function ContactLogForm({
  memberId,
  channel: startChannel,
  purpose,
  onSaved,
  onCancel,
}: {
  memberId: string;
  channel: ContactChannel;
  purpose: ContactPurpose;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const locale = useAdminLocale();
  const t = copy[locale];
  const id = useId();
  const [channel, setChannel] = useState(startChannel);
  const [outcome, setOutcome] = useState<ContactOutcome | "">(spoken(startChannel) ? "" : "messaged");
  const [followUp, setFollowUp] = useState("");
  // In the form, not a toast: a toast sits under an open dialog.
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const today = dhakaToday();
  const number = (n: number) => n.toLocaleString(locale === "bn" ? "bn-BD" : "en-GB");
  const soon = [
    { value: "", label: t.none },
    { value: addDays(today, 1), label: t.tomorrow },
    { value: addDays(today, 3), label: t.days(number(3)) },
    { value: addDays(today, 7), label: t.days(number(7)) },
  ];

  const changeChannel = (next: ContactChannel) => {
    setChannel(next);
    // "Message sent" is no outcome of a call, and the likely one of a message.
    if (spoken(next) && outcome === "messaged") setOutcome("");
    if (!spoken(next) && !outcome) setOutcome("messaged");
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!outcome) {
      setError(t.pick);
      return;
    }
    setError(null);
    const form = new FormData(event.currentTarget);
    form.set("member_id", memberId);
    form.set("follow_up_on", followUp);
    startTransition(async () => {
      const result = await logMemberContact(form);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const detail: LoggedContact = {
        member_id: memberId,
        last_at: new Date().toISOString(),
        channel,
        outcome,
        follow_up_on: followUp || null,
      };
      window.dispatchEvent(new CustomEvent(CONTACT_EVENT, { detail }));
      onSaved();
    });
  };

  return (
    <form onSubmit={submit} className="@container space-y-4 rounded-xl border border-brand-200 bg-brand-50/50 p-4">
      <div className="grid gap-3 @sm:grid-cols-2">
        <label className="text-sm font-medium text-ink-700">
          {t.channel}
          <select
            name="channel"
            value={channel}
            onChange={(event) => changeChannel(event.target.value as ContactChannel)}
            className={cn(fieldClass, "mt-1.5")}
          >
            {contactChannels.map((c) => (
              <option key={c} value={c}>
                {channelLabels[c][locale]}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium text-ink-700">
          {t.purpose}
          <select name="purpose" defaultValue={purpose} className={cn(fieldClass, "mt-1.5")}>
            {contactPurposes.map((p) => (
              <option key={p} value={p}>
                {purposeLabels[p][locale]}
              </option>
            ))}
          </select>
        </label>
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-ink-700">{t.outcome}</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {contactOutcomes
            .filter((o) => o !== "messaged" || !spoken(channel))
            .map((o) => (
              <label key={o} className={chipClass}>
                <input
                  type="radio"
                  name="outcome"
                  value={o}
                  checked={outcome === o}
                  onChange={() => setOutcome(o)}
                  className="sr-only"
                />
                {outcomeLabels[o][locale]}
              </label>
            ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium text-ink-700">{t.followUp}</legend>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          {soon.map((option) => (
            <label key={option.label} className={chipClass}>
              <input
                type="radio"
                name={`${id}-soon`}
                checked={followUp === option.value}
                onChange={() => setFollowUp(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          ))}
          <label className="flex items-center gap-2 text-sm text-ink-600">
            <span>{t.otherDay}</span>
            <input
              type="date"
              value={followUp}
              min={today}
              max={addDays(today, 366)}
              onChange={(event) => setFollowUp(event.target.value)}
              className={cn(fieldClass, "w-40")}
            />
          </label>
        </div>
      </fieldset>

      <label className="block text-sm font-medium text-ink-700">
        {t.note}
        <textarea
          name="note"
          rows={2}
          maxLength={NOTE_MAX}
          className="mt-1.5 w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm text-foreground outline-none transition-ui hover:border-ink-400 focus:border-brand-600"
        />
        <span className="mt-1 block text-xs font-normal text-ink-600">{t.noteHint}</span>
      </label>

      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {t.save}
        </Button>
        <Button type="button" variant="ghost" disabled={pending} onClick={onCancel}>
          {t.cancel}
        </Button>
      </div>
    </form>
  );
}
