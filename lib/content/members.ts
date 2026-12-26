import "server-only";

import { createPublicClient } from "@/lib/supabase/public";
import { createClient, createMemberClient } from "@/lib/supabase/server";
import {
  defaultMembershipSettings,
  isExpiringSoon,
  isNewMember,
  memberTags,
  memberTagIds,
  VERIFY_TOKEN_PATTERN,
  type MemberTag,
  type VerifiedCard,
  MEMBER_DOCUMENT_BUCKET,
  MEMBER_PAYMENT_BUCKET,
  memberStanding,
  type MemberPlan,
  type MemberRow,
  type MembershipSettings,
  type MemberStanding,
  type PaymentRow,
} from "@/lib/types/members";
import type { GrowthRow } from "@/lib/members/growth";
import { cachedPublic, contentTags, throwIf } from "./cache";

/**
 * Read side of membership.
 *
 * Only the fees and payment instructions are public, and only they are cached
 * across visitors. Everything about a member is read with the visitor's own
 * session, so RLS decides: a member sees their own row, an admin sees all.
 */

const SETTINGS_COLUMNS =
  "admission_fee, monthly_fee, yearly_fee, qr_image_url, pay_to_name, pay_to_number, instructions, instructions_en";

export const getMembershipSettings = cachedPublic(
  "getMembershipSettings",
  async (): Promise<MembershipSettings> => {
    const { data, error } = await createPublicClient()
      .from("membership_settings")
      .select(SETTINGS_COLUMNS)
      .maybeSingle();
    throwIf("membership_settings", error);
    return (data as MembershipSettings | null) ?? defaultMembershipSettings;
  },
  [contentTags.membership],
  defaultMembershipSettings
);

/** For the admin settings form: never from the cache, or a save could write stale fees back. */
export async function getMembershipSettingsFresh(): Promise<MembershipSettings> {
  const supabase = await createClient();
  const { data } = await supabase.from("membership_settings").select(SETTINGS_COLUMNS).maybeSingle();
  return (data as MembershipSettings | null) ?? defaultMembershipSettings;
}

export type MyMembership = {
  userId: string;
  email: string | null;
  member: MemberRow | null;
  payments: PaymentRow[];
  /** What the sign-up form stored on the login, to prefill a missing profile. */
  prefill: MemberPrefill;
};

export type MemberPrefill = {
  full_name?: string;
  phone?: string;
  district?: string;
  blood_group?: string;
  profession?: string;
  profession_other?: string;
  roles?: string[];
};

/** The signed-in visitor's own membership, or null when signed out. */
export async function getMyMembership(): Promise<MyMembership | null> {
  const supabase = await createMemberClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: member }, { data: payments }] = await Promise.all([
    supabase.from("members").select("*").eq("id", user.id).maybeSingle(),
    supabase
      .from("member_payments")
      .select("*")
      .eq("member_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const text = (key: string) => (typeof meta[key] === "string" ? (meta[key] as string) : undefined);

  return {
    userId: user.id,
    email: user.email ?? null,
    member: (member as MemberRow | null) ?? null,
    payments: (payments as PaymentRow[] | null) ?? [],
    prefill: {
      full_name: text("full_name"),
      phone: text("phone"),
      district: text("district"),
      blood_group: text("blood_group"),
      profession: text("profession"),
      profession_other: text("profession_other"),
      roles: Array.isArray(meta.roles) ? meta.roles.filter((r): r is string => typeof r === "string") : undefined,
    },
  };
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export type MemberListRow = MemberRow & {
  standing: MemberStanding;
  pendingPayment: boolean;
  /** The payment waiting for a check (one at most per member), for a link to it. */
  pendingPaymentId: string | null;
  pendingPlan: MemberPlan | null;
  tags: MemberTag[];
  /** Registered within the rolling NEW_MEMBER_DAYS window. */
  isNew: boolean;
};

/** A saved view over the derived tags, plus "new in the last 30 days". */
export const memberSegments = ["new", ...memberTagIds] as const;
export type MemberSegment = (typeof memberSegments)[number];

/** Members who gave no district, as a district filter value. */
export const NO_DISTRICT = "none";

export type MemberFilters = {
  q: string;
  /**
   * "renewal": ending within the renewal window, or lapsed in the last 60 days.
   * "paid": in good standing now (active or lifetime).
   */
  standing: MemberStanding | "paid" | "pending" | "renewal" | "";
  district: string;
  profession: string;
  role: string;
  segment: MemberSegment | "";
  blood: string;
};

export function parseMemberFilters(params: Record<string, string | string[] | undefined>): MemberFilters {
  const one = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  };
  const standing = one("standing");
  const standings: readonly string[] = ["free", "active", "expired", "lifetime", "paid", "pending", "renewal"];
  const segment = one("segment");
  return {
    q: one("q").slice(0, 100),
    standing: standings.includes(standing) ? (standing as MemberFilters["standing"]) : "",
    district: one("district").slice(0, 40),
    profession: one("profession").slice(0, 40),
    role: one("role").slice(0, 40),
    segment: (memberSegments as readonly string[]).includes(segment) ? (segment as MemberSegment) : "",
    blood: one("blood").slice(0, 3),
  };
}

export function memberQuery(filters: MemberFilters, extra: Record<string, string> = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, ...extra })) {
    if (value) params.set(key, value);
  }
  return params.toString();
}

/**
 * Every member, newest first, with where each stands. Filtered in memory: the
 * list is hundreds of rows, and one read serves the counts, the table and the
 * export alike.
 */
export async function getAllMembers(): Promise<{ ok: true; members: MemberListRow[] } | { ok: false }> {
  const supabase = await createClient();
  // The API returns at most 1000 rows per request; past that a single read
  // would silently drop the oldest members from the list and the export.
  const rows: MemberRow[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("members")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) {
      console.warn("[members] list:", error.message);
      return { ok: false };
    }
    rows.push(...((data as MemberRow[] | null) ?? []));
    if (!data || data.length < PAGE) break;
  }
  const { data: pending } = await supabase
    .from("member_payments")
    .select("id, member_id, plan")
    .eq("status", "pending");

  const waiting = new Map(
    ((pending ?? []) as { id: string; member_id: string; plan: MemberPlan }[]).map((row) => [row.member_id, row])
  );
  const now = Date.now();
  return {
    ok: true,
    members: rows.map((member) => ({
      ...member,
      standing: memberStanding(member, now),
      pendingPayment: waiting.has(member.id),
      pendingPaymentId: waiting.get(member.id)?.id ?? null,
      pendingPlan: waiting.get(member.id)?.plan ?? null,
      tags: memberTags(member),
      isNew: isNewMember(member, now),
    })),
  };
}

const PAGE = 1000;
const LAPSED_FOLLOW_UP_DAYS = 60;

/** Due for a renewal reminder: ending soon, or lapsed recently enough to call. */
export function needsRenewal(member: Pick<MemberRow, "plan" | "expires_at">, now: number = Date.now()) {
  if (member.plan !== "general" || !member.expires_at) return false;
  const ends = new Date(member.expires_at).getTime();
  return isExpiringSoon(member, now) || (ends <= now && now - ends <= LAPSED_FOLLOW_UP_DAYS * 86_400_000);
}

export function filterMembers(members: MemberListRow[], filters: MemberFilters) {
  const q = filters.q.toLowerCase();
  const digits = q.replace(/[^\d]/g, "");
  const now = Date.now();
  return members.filter((m) => {
    if (filters.standing === "paid") {
      if (m.standing !== "active" && m.standing !== "lifetime") return false;
    } else if (filters.standing === "pending") {
      if (!m.pendingPayment) return false;
    } else if (filters.standing === "renewal") {
      if (!needsRenewal(m, now)) return false;
    } else if (filters.standing && m.standing !== filters.standing) {
      return false;
    }
    if (filters.district === NO_DISTRICT) {
      if (m.district) return false;
    } else if (filters.district && m.district !== filters.district) {
      return false;
    }
    if (filters.profession && m.profession !== filters.profession) return false;
    if (filters.role && !(m.interests ?? []).includes(filters.role)) return false;
    if (filters.segment === "new") {
      if (!m.isNew) return false;
    } else if (filters.segment && !m.tags.includes(filters.segment)) {
      return false;
    }
    if (filters.blood && m.blood_group !== filters.blood) return false;
    if (q) {
      const haystack = [m.full_name, m.full_name_en, m.email, m.member_code].filter(Boolean).join(" ").toLowerCase();
      const phoneHit = digits.length >= 4 && m.phone.includes(digits);
      if (!haystack.includes(q) && !phoneHit) return false;
    }
    return true;
  });
}

/** What the review needs to judge an application without opening the member page. */
const QUEUE_MEMBER_COLUMNS =
  "id, full_name, full_name_en, phone, email, member_code, plan, expires_at, photo_url, district, blood_group, designation, designation_en, profession, profession_other, interests, id_document_type, id_document_path, remarks, created_at";

export type QueueMember = Pick<
  MemberRow,
  | "id"
  | "full_name"
  | "full_name_en"
  | "phone"
  | "email"
  | "member_code"
  | "plan"
  | "expires_at"
  | "photo_url"
  | "district"
  | "blood_group"
  | "designation"
  | "designation_en"
  | "profession"
  | "profession_other"
  | "interests"
  | "id_document_type"
  | "id_document_path"
  | "remarks"
  | "created_at"
>;

export type PaymentWithMember = PaymentRow & {
  member: QueueMember | null;
  screenshotUrl: string | null;
  /** One-hour link to the member's proof of identity; pending payments only. */
  idDocumentUrl: string | null;
};

/** One-hour links: the screenshots live in a private bucket. */
async function withScreenshotLinks<T extends PaymentRow>(rows: T[]): Promise<(T & { screenshotUrl: string | null })[]> {
  const paths = rows.map((row) => row.screenshot_path).filter((path): path is string => Boolean(path));
  if (!paths.length) return rows.map((row) => ({ ...row, screenshotUrl: null }));

  const supabase = await createClient();
  const { data } = await supabase.storage.from(MEMBER_PAYMENT_BUCKET).createSignedUrls(paths, 3600);
  const links = new Map((data ?? []).map((entry) => [entry.path, entry.signedUrl]));
  return rows.map((row) => ({
    ...row,
    screenshotUrl: (row.screenshot_path && links.get(row.screenshot_path)) || null,
  }));
}

export async function getPaymentQueue(
  status: PaymentRow["status"]
): Promise<{ ok: true; payments: PaymentWithMember[] } | { ok: false }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("member_payments")
    .select(`*, member:members(${QUEUE_MEMBER_COLUMNS})`)
    .eq("status", status)
    // The queue reads oldest first; the history newest first.
    .order("created_at", { ascending: status === "pending" })
    .limit(200);
  if (error) {
    console.warn("[members] payments:", error.message);
    return { ok: false };
  }
  const rows = await withScreenshotLinks((data as Omit<PaymentWithMember, "screenshotUrl" | "idDocumentUrl">[] | null) ?? []);

  // Only the queue opens documents, and in one request rather than one per row.
  const documents = status === "pending"
    ? rows.map((row) => row.member?.id_document_path).filter((path): path is string => Boolean(path))
    : [];
  const signed = documents.length
    ? (await supabase.storage.from(MEMBER_DOCUMENT_BUCKET).createSignedUrls(documents, 3600)).data ?? []
    : [];
  const links = new Map(signed.map((entry) => [entry.path, entry.signedUrl]));

  return {
    ok: true,
    payments: rows.map((row) => ({
      ...row,
      idDocumentUrl: (row.member?.id_document_path && links.get(row.member.id_document_path)) || null,
    })),
  };
}

export async function getPendingPaymentCount(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("member_payments")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  return count ?? 0;
}

export async function getMemberDetail(id: string): Promise<{
  member: MemberRow;
  payments: (PaymentRow & { screenshotUrl: string | null })[];
  /** One-hour link to the private ID document, for admins. */
  idDocumentUrl: string | null;
} | null> {
  const supabase = await createClient();
  const [{ data: member }, { data: payments }] = await Promise.all([
    supabase.from("members").select("*").eq("id", id).maybeSingle(),
    supabase.from("member_payments").select("*").eq("member_id", id).order("created_at", { ascending: false }),
  ]);
  if (!member) return null;
  const row = member as MemberRow;
  const [linked, document] = await Promise.all([
    withScreenshotLinks((payments as PaymentRow[] | null) ?? []),
    row.id_document_path
      ? supabase.storage.from(MEMBER_DOCUMENT_BUCKET).createSignedUrl(row.id_document_path, 3600)
      : Promise.resolve(null),
  ]);
  return { member: row, payments: linked, idDocumentUrl: document?.data?.signedUrl ?? null };
}

/**
 * The public card behind an ID card's QR. Uncached on purpose: a scan must
 * say "expired" the day the membership lapses, and a reissued card's old QR
 * must stop working at once.
 */
export async function getVerifiedCard(token: string): Promise<VerifiedCard | null> {
  if (!VERIFY_TOKEN_PATTERN.test(token)) return null;
  const { data, error } = await createPublicClient().rpc("verify_member_card", { p_token: token });
  if (error) {
    console.warn("[members] verify:", error.message);
    return null;
  }
  return ((data as VerifiedCard[] | null) ?? [])[0] ?? null;
}

/** Daily activity for the growth charts; aggregated in the database (admin only). */
export async function getMemberGrowth(): Promise<{ ok: true; rows: GrowthRow[] } | { ok: false }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("member_growth");
  if (error) {
    console.warn("[members] growth:", error.message);
    return { ok: false };
  }
  return { ok: true, rows: (data as GrowthRow[] | null) ?? [] };
}
