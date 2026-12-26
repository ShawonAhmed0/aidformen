"use server";

import { contentTags } from "@/lib/content/cache";
import { createMemberClient } from "@/lib/supabase/server";
import { type ActionResult, fail, ok, refreshPublicSite, requireAdmin } from "./shared";

/**
 * Comments on archive posts. Who may comment and how often is decided by
 * submit_archive_comment (migration 0025); the checks here are for clear
 * messages.
 *
 * Member actions never refresh the public cache: only an approval can change
 * what visitors see, and letting any member trigger a site-wide revalidation
 * would hand them a lever on the whole site's load.
 */

type Lang = "bn" | "en";
const say = (lang: Lang, bn: string, en: string) => (lang === "en" ? en : bn);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const memberErrors: Record<string, [string, string]> = {
  "42501": ["আপনি লগইন করা নেই।", "You are not signed in."],
  P0010: [
    "মন্তব্য করতে সক্রিয় সাধারণ বা আজীবন সদস্যপদ লাগে।",
    "Commenting needs an active general or lifetime membership.",
  ],
  P0011: ["পোস্টটি পাওয়া যায়নি।", "Post not found."],
  P0012: [
    "আপনার পাঁচটি মন্তব্য অনুমোদনের অপেক্ষায় আছে। অনুমোদনের পর আবার লিখুন।",
    "Five of your comments are awaiting approval. Please wait before writing more.",
  ],
  "22023": ["মন্তব্য ২ থেকে ২০০০ অক্ষরের মধ্যে লিখুন।", "Write between 2 and 2000 characters."],
};

export async function submitArchiveComment(form: FormData): Promise<ActionResult> {
  const lang: Lang = form.get("locale") === "en" ? "en" : "bn";
  const entryId = String(form.get("entry_id") ?? "");
  const body = String(form.get("body") ?? "").trim();
  if (!UUID.test(entryId)) return fail(say(lang, "পোস্টটি পাওয়া যায়নি।", "Post not found."));
  if (body.length < 2 || body.length > 2000) return fail(memberErrors["22023"][lang === "en" ? 1 : 0]);

  const supabase = await createMemberClient();
  const { error } = await supabase.rpc("submit_archive_comment", { p_entry: entryId, p_body: body });
  if (error) {
    const known = error.code ? memberErrors[error.code] : undefined;
    if (known) return fail(known[lang === "en" ? 1 : 0]);
    console.error("[comments] submit:", error.code, error.message);
    return fail(say(lang, "মন্তব্য পাঠানো যায়নি। আবার চেষ্টা করুন।", "The comment couldn't be sent. Try again."));
  }
  return ok();
}

/** A member takes back a comment that hasn't been approved yet (RLS allows no more). */
export async function withdrawArchiveComment(commentId: string): Promise<ActionResult> {
  if (!UUID.test(commentId)) return ok();
  const supabase = await createMemberClient();
  await supabase.from("archive_comments").delete().eq("id", commentId).eq("status", "pending");
  return ok();
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

export async function moderateArchiveComment(
  commentId: string,
  status: "approved" | "rejected"
): Promise<ActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return fail(auth.error);
  if (!UUID.test(commentId) || (status !== "approved" && status !== "rejected")) {
    return fail("মন্তব্যটি পাওয়া যায়নি।");
  }

  const {
    data: { user },
  } = await auth.supabase.auth.getUser();
  const { data, error } = await auth.supabase
    .from("archive_comments")
    .update({ status, reviewed_by: user?.id ?? null, reviewed_at: new Date().toISOString() })
    .eq("id", commentId)
    .select("id");
  if (error) {
    console.error("[comments] moderate:", error.code, error.message);
    return fail("কাজটি করা যায়নি। আবার চেষ্টা করুন।");
  }
  if (!data?.length) return fail("মন্তব্যটি পাওয়া যায়নি।");

  refreshPublicSite(contentTags.comments);
  return ok();
}

export async function deleteArchiveComment(commentId: string): Promise<ActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return fail(auth.error);
  if (!UUID.test(commentId)) return fail("মন্তব্যটি পাওয়া যায়নি।");

  const { error } = await auth.supabase.from("archive_comments").delete().eq("id", commentId);
  if (error) {
    console.error("[comments] delete:", error.code, error.message);
    return fail("মুছে ফেলা যায়নি। আবার চেষ্টা করুন।");
  }
  refreshPublicSite(contentTags.comments);
  return ok();
}
