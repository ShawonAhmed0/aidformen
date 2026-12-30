"use client";

import { useState, useTransition } from "react";
import { BellOff, CircleCheck, Loader2, Mail, MessageCircle, PenLine, Phone } from "lucide-react";

import { useAdminLocale } from "@/components/admin/AdminLocale";
import { Button, buttonVariants } from "@/components/ui/button";
import { setDoNotContact } from "@/lib/actions/outreach";
import { memberStanding, type MemberRow } from "@/lib/types/members";
import { fillMessage, messageTemplates, whatsappLink, type ContactChannel, type ContactPurpose } from "@/lib/types/outreach";
import { cn } from "@/lib/utils";
import { ContactLogForm } from "./ContactLogForm";

const copy = {
  bn: {
    call: "কল করুন",
    whatsapp: "WhatsApp",
    remind: "WhatsApp-এ নবায়নের কথা জানান",
    email: "ইমেইল",
    log: "যোগাযোগ লিখে রাখুন",
    after: "ফোন বা WhatsApp আলাদা অ্যাপে খোলে। কী হলো তা এখানে লিখে রাখুন, না লিখলে লগে কিছু থাকবে না।",
    saved: "যোগাযোগ লেখা হয়েছে।",
    optedOut: "এই সদস্য যোগাযোগ চান না। পুনঃযোগাযোগের কোনো তালিকায় আসবেন না।",
    optOut: "আর যোগাযোগ নয়",
    optIn: "আবার যোগাযোগ করা যাবে",
  },
  en: {
    call: "Call",
    whatsapp: "WhatsApp",
    remind: "Remind to renew on WhatsApp",
    email: "Email",
    log: "Log a contact",
    after: "The phone and WhatsApp open in their own apps. Note what happened here, or nothing is recorded.",
    saved: "Contact logged.",
    optedOut: "This member asked not to be contacted, and is left out of every re-contact list.",
    optOut: "Do not contact",
    optIn: "Allow contact again",
  },
};

/**
 * Ways to reach one member, and the form that records what came of it. Used in
 * the drawer and on the member page; `onChanged` re-reads whichever it is.
 */
export function ContactPanel({
  member,
  onChanged,
}: {
  member: Pick<MemberRow, "id" | "full_name" | "phone" | "email" | "plan" | "expires_at"> & { do_not_contact: boolean };
  onChanged: () => void;
}) {
  const t = copy[useAdminLocale()];
  const [logging, setLogging] = useState<{ channel: ContactChannel; purpose: ContactPurpose } | null>(null);
  // Said here rather than in a toast: a toast sits under an open dialog.
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const lapses = member.plan === "general" && Boolean(member.expires_at);
  const purpose: ContactPurpose = lapses ? "renewal" : memberStanding(member) === "free" ? "upgrade" : "other";
  // The message about an expiry only fits someone who has one.
  const message = lapses ? fillMessage(messageTemplates.renewal, member) : null;

  const start = (channel: ContactChannel) => {
    setSaid(null);
    setLogging({ channel, purpose });
  };
  const toggle = () =>
    startTransition(async () => {
      const result = await setDoNotContact(member.id, !member.do_not_contact);
      setSaid(result.ok ? null : { ok: false, text: result.error });
      if (result.ok) onChanged();
    });

  return (
    <div className="space-y-3">
      {member.do_not_contact ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-danger-line bg-danger-soft p-4">
          <BellOff className="size-5 shrink-0 text-danger" aria-hidden="true" />
          <p className="min-w-40 flex-1 text-sm text-ink-900">{t.optedOut}</p>
          <Button type="button" variant="outline" disabled={pending} onClick={toggle}>
            {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {t.optIn}
          </Button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <a
              href={whatsappLink(member.phone, message)}
              target="_blank"
              rel="noreferrer"
              onClick={() => start("whatsapp")}
              className={buttonVariants()}
            >
              <MessageCircle aria-hidden="true" />
              {message ? t.remind : t.whatsapp}
            </a>
            <a href={`tel:${member.phone}`} onClick={() => start("call")} className={cn(buttonVariants({ variant: "outline" }))}>
              <Phone aria-hidden="true" />
              {t.call}
            </a>
            {member.email && (
              <a href={`mailto:${member.email}`} onClick={() => start("email")} className={cn(buttonVariants({ variant: "outline" }))}>
                <Mail aria-hidden="true" />
                {t.email}
              </a>
            )}
          </div>
          <div className="flex flex-wrap gap-x-2">
            <Button type="button" variant="ghost" onClick={() => start("call")}>
              <PenLine aria-hidden="true" />
              {t.log}
            </Button>
            <Button type="button" variant="ghost" disabled={pending} onClick={toggle}>
              {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <BellOff aria-hidden="true" />}
              {t.optOut}
            </Button>
          </div>
        </>
      )}

      {said && (
        <p
          role={said.ok ? "status" : "alert"}
          className={
            said.ok
              ? "flex items-center gap-2 rounded-lg bg-success-soft px-4 py-3 text-sm text-success"
              : "rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger"
          }
        >
          {said.ok && <CircleCheck className="size-4 shrink-0" aria-hidden="true" />}
          {said.text}
        </p>
      )}

      {logging && !member.do_not_contact && (
        <>
          <p className="text-sm text-ink-600">{t.after}</p>
          <ContactLogForm
            key={`${logging.channel}-${logging.purpose}`}
            memberId={member.id}
            channel={logging.channel}
            purpose={logging.purpose}
            onCancel={() => setLogging(null)}
            onSaved={() => {
              setLogging(null);
              setSaid({ ok: true, text: t.saved });
              onChanged();
            }}
          />
        </>
      )}
    </div>
  );
}
