"use server";

import { revalidatePath } from "next/cache";

import { memberQuery, parseMemberFilters } from "@/lib/content/members";
import {
  contactChannels,
  contactOutcomes,
  contactPurposes,
  NOTE_MAX,
  parseContactFilter,
} from "@/lib/types/outreach";
import { addDays, dhakaToday } from "@/lib/members/growth";
import { type ActionResult, enumField, fail, FieldError, guarded, ok, optionalText, requireAdmin, requiredText } from "./shared";

/**
 * What an admin records about contacting members. Nothing here sends
 * anything, and a logged contact can't be edited or removed: the database
 * grants insert and select only (migration 0035).
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function dbError(scope: string, error: { code?: string; message: string }) {
  console.error(`[outreach] ${scope}:`, error.code, error.message);
  // The table or function is missing: the migration hasn't been run.
  if (error.code === "PGRST205" || error.code === "PGRST202" || error.code === "42P01" || error.code === "PGRST204") {
    return fail("ডেটাবেসে মাইগ্রেশন 0035 এখনো চালানো হয়নি।");
  }
  return fail("সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
}

export async function logMemberContact(form: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const auth = await requireAdmin();
    if (!auth.ok) return fail(auth.error);

    const member = (form.get("member_id") as string | null) ?? "";
    if (!UUID.test(member)) return fail("সদস্যটি পাওয়া যায়নি।");
    const outcome = (form.get("outcome") as string | null) ?? "";
    if (!(contactOutcomes as readonly string[]).includes(outcome)) throw new FieldError("কী হলো তা বেছে নিন।");

    const followUp = ((form.get("follow_up_on") as string | null) ?? "").trim();
    if (followUp) {
      const today = dhakaToday();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(followUp) || followUp < today || followUp > addDays(today, 366)) {
        throw new FieldError("ফলো-আপের তারিখটি আজ থেকে এক বছরের মধ্যে দিন।");
      }
    }

    const { error } = await auth.supabase.from("member_contacts").insert({
      member_id: member,
      channel: enumField(form, "channel", contactChannels, "call"),
      purpose: enumField(form, "purpose", contactPurposes, "other"),
      outcome,
      note: optionalText(form, "note", NOTE_MAX, "নোট"),
      follow_up_on: followUp || null,
    });
    return error ? dbError("log contact", error) : ok();
  });
}

export async function setDoNotContact(memberId: string, value: boolean): Promise<ActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return fail(auth.error);
  if (!UUID.test(memberId)) return fail("সদস্যটি পাওয়া যায়নি।");

  const { data, error } = await auth.supabase
    .from("members")
    .update({ do_not_contact: value === true })
    .eq("id", memberId)
    .select("id");
  if (error) return dbError("do not contact", error);
  return data?.length ? ok() : fail("সদস্যটি পাওয়া যায়নি।");
}

/** Keeps the filters in view under a name. Read back through the same parsers as the address bar. */
export async function saveSegment(form: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const auth = await requireAdmin();
    if (!auth.ok) return fail(auth.error);

    const name = requiredText(form, "name", "তালিকার নাম", 60);
    const params = Object.fromEntries(new URLSearchParams(((form.get("query") as string | null) ?? "").slice(0, 2000)));
    const contact = parseContactFilter(params.contact);
    const query = memberQuery(parseMemberFilters(params), contact ? { contact } : {});
    if (!query) throw new FieldError("আগে অন্তত একটি ছাঁকনি দিন।");
    if (query.length > 500) throw new FieldError("ছাঁকনিটি বেশি বড়।");

    const { error } = await auth.supabase.from("member_segments").insert({ name, query });
    if (error?.code === "23505") return fail("এই নামে একটি তালিকা আগেই আছে।");
    if (error) return dbError("save segment", error);
    revalidatePath("/admin/members/outreach");
    return ok();
  });
}

export async function deleteSegment(id: string): Promise<ActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return fail(auth.error);
  if (!UUID.test(id)) return fail("তালিকাটি পাওয়া যায়নি।");

  const { error } = await auth.supabase.from("member_segments").delete().eq("id", id);
  if (error) return dbError("delete segment", error);
  revalidatePath("/admin/members/outreach");
  return ok();
}
