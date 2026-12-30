/**
 * Re-contact: who was called or messaged, what came of it, and the filters a
 * list of people to contact is made from. Migration 0035 is the authority on
 * what may be stored; ids are shared with its CHECK constraints.
 *
 * The site sends nothing itself. WhatsApp and the phone are opened with the
 * member's number, and the admin records what happened.
 */

import { SITE_ORIGIN } from "@/lib/site";
import { memberStanding, type MemberRow, type PaymentRow } from "./members";

export const contactChannels = ["call", "whatsapp", "sms", "email", "in_person"] as const;
export type ContactChannel = (typeof contactChannels)[number];

export const channelLabels: Record<ContactChannel, { bn: string; en: string }> = {
  call: { bn: "ফোন কল", en: "Phone call" },
  whatsapp: { bn: "WhatsApp", en: "WhatsApp" },
  sms: { bn: "SMS", en: "SMS" },
  email: { bn: "ইমেইল", en: "Email" },
  in_person: { bn: "সরাসরি দেখা", en: "In person" },
};

export const contactPurposes = ["renewal", "upgrade", "welcome", "writing", "event", "other"] as const;
export type ContactPurpose = (typeof contactPurposes)[number];

export const purposeLabels: Record<ContactPurpose, { bn: string; en: string }> = {
  renewal: { bn: "নবায়ন", en: "Renewal" },
  upgrade: { bn: "সাধারণ সদস্য হওয়ার আমন্ত্রণ", en: "Invite to become a general member" },
  welcome: { bn: "স্বাগত", en: "Welcome" },
  writing: { bn: "লেখা আহ্বান", en: "Call for writing" },
  event: { bn: "অনুষ্ঠানের আমন্ত্রণ", en: "Event invitation" },
  other: { bn: "অন্যান্য", en: "Other" },
};

export const contactOutcomes = [
  "messaged",
  "reached",
  "will_pay",
  "call_back",
  "no_answer",
  "declined",
  "wrong_number",
] as const;
export type ContactOutcome = (typeof contactOutcomes)[number];

export const outcomeLabels: Record<ContactOutcome, { bn: string; en: string }> = {
  messaged: { bn: "বার্তা পাঠিয়েছি", en: "Message sent" },
  reached: { bn: "কথা হয়েছে", en: "Spoke to them" },
  will_pay: { bn: "ফি দেবেন বলেছেন", en: "Said they will pay" },
  call_back: { bn: "পরে কথা বলতে বলেছেন", en: "Asked to talk later" },
  no_answer: { bn: "সাড়া দেননি", en: "No answer" },
  declined: { bn: "আগ্রহী নন", en: "Not interested" },
  wrong_number: { bn: "ভুল নম্বর", en: "Wrong number" },
};

export const NOTE_MAX = 1000;

/** At this many contacts in seven days a member is flagged as contacted enough. */
export const WEEKLY_CONTACT_LIMIT = 2;

/** Nobody should be called or messaged from 9 pm to 9 am, Dhaka time. */
const QUIET_FROM = 21;
const QUIET_UNTIL = 9;

export function isQuietHour(now: number = Date.now()) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "Asia/Dhaka" }).format(new Date(now))
  );
  return hour >= QUIET_FROM || hour < QUIET_UNTIL;
}

/** A member's latest contact, from member_contact_summary(). */
export type ContactSummary = {
  member_id: string;
  last_at: string;
  channel: ContactChannel;
  outcome: ContactOutcome;
  /** YYYY-MM-DD, from the latest contact only. */
  follow_up_on: string | null;
  /** Contacts in the last seven days. */
  week: number;
};

export type ContactEntry = {
  id: number;
  channel: ContactChannel;
  purpose: ContactPurpose;
  outcome: ContactOutcome;
  note: string | null;
  follow_up_on: string | null;
  created_at: string;
  staff: string | null;
};

export type SavedSegment = { id: string; name: string; query: string };

export type AuditEntry = {
  id: number;
  action: "changed" | "payment_approved" | "payment_rejected" | "removed";
  changes: {
    plan?: [string, string] | string;
    expires_at?: [string | null, string | null];
    designation?: [string | null, string | null];
    do_not_contact?: [boolean, boolean];
    card_reissued?: true;
    amount?: number;
  };
  created_at: string;
  /** Null when the change was made in the database rather than by an admin. */
  staff: string | null;
};

/** By when a member was last contacted. */
export const contactFilters = ["followup", "never", "30d"] as const;
export type ContactFilter = (typeof contactFilters)[number] | "";

export function parseContactFilter(value: string | string[] | undefined): ContactFilter {
  const one = Array.isArray(value) ? value[0] : value;
  return (contactFilters as readonly string[]).includes(one ?? "") ? (one as ContactFilter) : "";
}

export function matchesContact(filter: ContactFilter, contact: ContactSummary | undefined, today: string, now: number = Date.now()) {
  if (filter === "never") return !contact;
  if (filter === "followup") return Boolean(contact?.follow_up_on && contact.follow_up_on <= today);
  if (filter === "30d") return !contact || now - new Date(contact.last_at).getTime() > 30 * 86_400_000;
  return true;
}

/** One member's money, writing and contact history (GET /admin/members/<id>/ledger). */
export type MemberLedger = {
  member: Pick<
    MemberRow,
    | "id"
    | "full_name"
    | "full_name_en"
    | "phone"
    | "email"
    | "photo_url"
    | "district"
    | "profession"
    | "profession_other"
    | "plan"
    | "expires_at"
    | "member_code"
    | "created_at"
  > & { do_not_contact: boolean };
  payments: (PaymentRow & { staff: string | null })[];
  fees: { monthly_fee: number; yearly_fee: number };
  /** Null when that read failed (migration 0035 not applied yet, say). */
  comments: LedgerComment[] | null;
  contacts: ContactEntry[] | null;
  changes: AuditEntry[] | null;
};

export type LedgerComment = {
  id: string;
  body: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  entry: { id: string; heading: string } | null;
};

// ---------------------------------------------------------------------------
// Ready messages
// ---------------------------------------------------------------------------

const ACCOUNT = `${SITE_ORIGIN}/bn/account`;

/**
 * Bengali whatever the admin's language is: they go to the member. {নাম} and
 * {মেয়াদ} are filled in per person, and stay editable words in the box.
 */
export const messageTemplates: Record<ContactPurpose, string> = {
  renewal: `আসসালামু আলাইকুম {নাম}, এইড ফর মেন ফাউন্ডেশনে আপনার সদস্যপদের মেয়াদ {মেয়াদ}। নবায়ন করতে: ${ACCOUNT}`,
  upgrade: `আসসালামু আলাইকুম {নাম}, এইড ফর মেন ফাউন্ডেশনের সঙ্গে থাকার জন্য ধন্যবাদ। সাধারণ সদস্য হলে আপনি সদস্য নম্বর ও পরিচয়পত্র পাবেন। বিস্তারিত: ${SITE_ORIGIN}/bn/membership/general`,
  welcome: `আসসালামু আলাইকুম {নাম}, এইড ফর মেন ফাউন্ডেশনে আপনাকে স্বাগত। যেকোনো প্রয়োজনে এই নম্বরে যোগাযোগ করতে পারেন। আপনার অ্যাকাউন্ট: ${ACCOUNT}`,
  writing: "আসসালামু আলাইকুম {নাম}, এইড ফর মেন ফাউন্ডেশন আপনার লেখা বা মতামত জানতে আগ্রহী। লেখাটি এখানেই পাঠিয়ে দিতে পারেন।",
  event: "আসসালামু আলাইকুম {নাম}, এইড ফর মেন ফাউন্ডেশনের একটি অনুষ্ঠানে আপনাকে আমন্ত্রণ জানাচ্ছি। \nঅনুষ্ঠান: \nতারিখ ও সময়: \nস্থান: ",
  other: "আসসালামু আলাইকুম {নাম}, এইড ফর মেন ফাউন্ডেশন থেকে যোগাযোগ করছি। ",
};

/** Null when the message speaks of an expiry the member doesn't have. */
export function fillMessage(
  template: string,
  member: Pick<MemberRow, "full_name" | "plan" | "expires_at">,
  now: number = Date.now()
): string | null {
  let expiry = "";
  if (template.includes("{মেয়াদ}")) {
    if (member.plan !== "general" || !member.expires_at) return null;
    const date = new Intl.DateTimeFormat("bn-BD", { dateStyle: "long", timeZone: "Asia/Dhaka" }).format(new Date(member.expires_at));
    expiry = `${date} তারিখে ${memberStanding(member, now) === "expired" ? "শেষ হয়েছে" : "শেষ হচ্ছে"}`;
  }
  return template.replaceAll("{নাম}", member.full_name).replaceAll("{মেয়াদ}", expiry);
}

/** Opens a chat with the member, the message typed in and not yet sent. */
export function whatsappLink(phone: string, message: string | null) {
  return `https://wa.me/88${phone}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
