import "server-only";

import { cache } from "react";

import { getMembershipSettings } from "@/lib/content/members";
import { addDays } from "@/lib/members/growth";
import { type CollectionFilters, type PaymentDayRow, WINDOW_DAYS } from "@/lib/members/collections";
import { createClient } from "@/lib/supabase/server";
import type { MemberRow, PaymentRow } from "@/lib/types/members";
import type {
  AuditEntry,
  ContactEntry,
  ContactSummary,
  LedgerComment,
  MemberLedger,
  SavedSegment,
} from "@/lib/types/outreach";

/**
 * Admin reads behind the collections page, the re-contact page and a member's
 * ledger. All of them use what migration 0035 adds, so each says when its read
 * failed rather than passing off nothing as zero.
 */

/** One clock for a whole render, so no two parts of a page disagree on what is due. */
export const requestTime = cache(() => Date.now());

type Db = Awaited<ReturnType<typeof createClient>>;

/** Names for the admins behind some ids; empty when it can't be read. */
async function staffNames(supabase: Db, ids: (string | null | undefined)[]): Promise<Record<string, string>> {
  const wanted = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (!wanted.length) return {};
  const { data, error } = await supabase.rpc("staff_names", { p_ids: wanted });
  if (error) {
    console.warn("[outreach] staff names:", error.message);
    return {};
  }
  return (data as Record<string, string> | null) ?? {};
}

export async function getContactSummaries(): Promise<Map<string, ContactSummary> | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("member_contact_summary");
  if (error) {
    console.warn("[outreach] contact summary:", error.message);
    return null;
  }
  return new Map(((data as ContactSummary[] | null) ?? []).map((row) => [row.member_id, row]));
}

export async function getSavedSegments(): Promise<SavedSegment[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("member_segments").select("id, name, query").order("name").limit(100);
  if (error) {
    console.warn("[outreach] segments:", error.message);
    return null;
  }
  return (data as SavedSegment[] | null) ?? [];
}

const LEDGER_MEMBER =
  "id, full_name, full_name_en, phone, email, photo_url, district, profession, profession_other, plan, expires_at, member_code, created_at";

/** One member's history. NID, address and documents stay on the member page. */
export async function getMemberLedger(id: string): Promise<MemberLedger | null> {
  const supabase = await createClient();
  const [member, optOut, payments, comments, contacts, changes, fees] = await Promise.all([
    supabase.from("members").select(LEDGER_MEMBER).eq("id", id).maybeSingle(),
    // On its own: before migration 0035 this column would fail the whole read.
    supabase.from("members").select("do_not_contact").eq("id", id).maybeSingle(),
    supabase.from("member_payments").select("*").eq("member_id", id).order("created_at", { ascending: false }).limit(200),
    supabase
      .from("archive_comments")
      .select("id, body, status, created_at, entry:archive_entries(id, heading)")
      .eq("member_id", id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("member_contacts")
      .select("id, channel, purpose, outcome, note, follow_up_on, staff_id, created_at")
      .eq("member_id", id)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("member_audit")
      .select("id, action, changes, actor_id, created_at")
      .eq("member_id", id)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(100),
    getMembershipSettings(),
  ]);
  if (payments.error) throw new Error(payments.error.message);
  if (!member.data) return null;

  type ContactRecord = Omit<ContactEntry, "staff"> & { staff_id: string | null };
  type AuditRecord = Omit<AuditEntry, "staff"> & { actor_id: string | null };
  const paymentRows = (payments.data as PaymentRow[] | null) ?? [];
  const contactRows = contacts.error ? null : ((contacts.data as ContactRecord[] | null) ?? []);
  const auditRows = changes.error ? null : ((changes.data as AuditRecord[] | null) ?? []);
  const names = await staffNames(supabase, [
    ...paymentRows.map((row) => row.reviewed_by),
    ...(contactRows ?? []).map((row) => row.staff_id),
    ...(auditRows ?? []).map((row) => row.actor_id),
  ]);
  const nameOf = (staff: string | null | undefined) => (staff && names[staff]) || null;

  return {
    member: {
      ...(member.data as Omit<MemberLedger["member"], "do_not_contact">),
      do_not_contact: Boolean((optOut.data as Pick<MemberRow, "do_not_contact"> | null)?.do_not_contact),
    },
    payments: paymentRows.map((row) => ({ ...row, staff: nameOf(row.reviewed_by) })),
    fees: { monthly_fee: fees.monthly_fee, yearly_fee: fees.yearly_fee },
    comments: comments.error ? null : ((comments.data as unknown as LedgerComment[] | null) ?? []),
    contacts: contactRows?.map(({ staff_id, ...row }) => ({ ...row, staff: nameOf(staff_id) })) ?? null,
    changes: auditRows?.map(({ actor_id, ...row }) => ({ ...row, staff: nameOf(actor_id) })) ?? null,
  };
}

// ---------------------------------------------------------------------------
// Collections
// ---------------------------------------------------------------------------

export type CollectionPayment = Pick<
  PaymentRow,
  "id" | "plan" | "months" | "admission" | "amount" | "method" | "trx_id" | "status" | "created_at"
> & {
  member: Pick<MemberRow, "id" | "full_name" | "full_name_en" | "member_code" | "photo_url" | "phone"> | null;
};

const COLLECTION_COLUMNS =
  "id, plan, months, admission, amount, method, trx_id, status, created_at, member:members(id, full_name, full_name_en, member_code, photo_url, phone)";

/** The most payments the page lists; the export has them all. */
export const COLLECTION_LIST_LIMIT = 200;
const PAGE = 1000;

/** Payments sent in on the days in view, newest first. Every page of them with `all`, for the export. */
export async function getCollectionPayments(
  filters: CollectionFilters,
  { all = false }: { all?: boolean } = {}
): Promise<CollectionPayment[] | null> {
  const supabase = await createClient();
  const from = filters.day || addDays(filters.to, 1 - WINDOW_DAYS);
  const until = addDays(filters.day || filters.to, 1);
  const rows: CollectionPayment[] = [];
  const size = all ? PAGE : COLLECTION_LIST_LIMIT;
  for (let start = 0; ; start += size) {
    let query = supabase
      .from("member_payments")
      .select(COLLECTION_COLUMNS)
      // Dhaka has no daylight saving: its midnight is always +06:00.
      .gte("created_at", `${from}T00:00:00+06:00`)
      .lt("created_at", `${until}T00:00:00+06:00`);
    if (filters.method) query = query.eq("method", filters.method);
    const { data, error } = await query
      .order("created_at", { ascending: false })
      .order("id")
      .range(start, start + size - 1);
    if (error) {
      console.warn("[collections] payments:", error.message);
      return null;
    }
    rows.push(...((data as unknown as CollectionPayment[] | null) ?? []));
    if (!all || !data || data.length < size) return rows;
  }
}

export async function getPaymentDays(to: string): Promise<PaymentDayRow[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("payment_days", { p_from: addDays(to, -WINDOW_DAYS), p_to: to });
  if (error) {
    console.warn("[collections] days:", error.message);
    return null;
  }
  return (data as PaymentDayRow[] | null) ?? [];
}

/** General members to call about renewing: ending within 30 days, or lapsed within 60. */
export async function getRenewalCounts(now: number = Date.now()): Promise<{ ending: number; lapsed: number } | null> {
  const supabase = await createClient();
  const at = (days: number) => new Date(now + days * 86_400_000).toISOString();
  const count = (from: string, to: string) =>
    supabase
      .from("members")
      .select("id", { count: "exact", head: true })
      .eq("plan", "general")
      .gt("expires_at", from)
      .lte("expires_at", to);
  const [ending, lapsed] = await Promise.all([count(at(0), at(30)), count(at(-60), at(0))]);
  if (ending.error || lapsed.error) return null;
  return { ending: ending.count ?? 0, lapsed: lapsed.count ?? 0 };
}

export async function getWaitingPayments(): Promise<number | null> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("member_payments")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  return error ? null : (count ?? 0);
}
