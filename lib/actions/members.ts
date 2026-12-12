"use server";

import { createClient } from "@/lib/supabase/server";
import { contentTags } from "@/lib/content/cache";
import {
  bloodGroups,
  districts,
  MEMBER_PAYMENT_BUCKET,
  MEMBER_PHOTO_BUCKET,
  isProfession,
  memberRoles,
  memberPlans,
  normalizeBdPhone,
  normalizeNid,
  paidPlans,
  paymentMethods,
} from "@/lib/types/members";
import {
  type ActionResult,
  enumField,
  fail,
  FieldError,
  guarded,
  intField,
  ok,
  optionalText,
  refreshPublicSite,
  requireAdmin,
  urlField,
} from "./shared";

/**
 * Membership mutations. The member-facing ones answer in the visitor's
 * language (the form sends `locale`), since an English-speaking member reads
 * them; the admin ones are Bengali like every other admin action.
 *
 * What a member may change is decided by the database (migration 0024): column
 * grants, RLS, and submit_member_payment pricing the payment itself. The checks
 * here are for clear messages.
 */

type Lang = "bn" | "en";
const langOf = (form: FormData): Lang => (form.get("locale") === "en" ? "en" : "bn");
const say = (lang: Lang, bn: string, en: string) => (lang === "en" ? en : bn);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function signedInUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

function ownPhotoUrl(value: string | null, userId: string, lang: Lang): string | null {
  if (!value) return null;
  const prefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${MEMBER_PHOTO_BUCKET}/${userId}/`;
  if (!value.startsWith(prefix)) {
    throw new FieldError(say(lang, "ছবিটি আবার আপলোড করুন।", "Please upload the photo again."));
  }
  return value;
}

/** Creates the signed-in visitor's member profile, or updates it. */
export async function saveMemberProfile(form: FormData): Promise<ActionResult> {
  const lang = langOf(form);
  return guarded(async () => {
    const { supabase, user } = await signedInUser();
    if (!user) return fail(say(lang, "আপনি লগইন করা নেই।", "You are not signed in."));

    const fullName = (form.get("full_name") as string | null)?.trim() ?? "";
    if (!fullName) return fail(say(lang, "আপনার নাম লিখুন।", "Enter your name."));
    if (fullName.length > 120) return fail(say(lang, "নাম অনেক বড়।", "The name is too long."));

    const phone = normalizeBdPhone((form.get("phone") as string | null) ?? "");
    if (!phone) {
      return fail(say(lang, "সঠিক মোবাইল নম্বর দিন, যেমন 01712345678।", "Enter a valid mobile number, e.g. 01712345678."));
    }

    const nidInput = (form.get("nid") as string | null)?.trim() ?? "";
    const nid = nidInput ? normalizeNid(nidInput) : null;
    if (nidInput && !nid) {
      return fail(say(lang, "NID নম্বর ১০, ১৩ বা ১৭ অঙ্কের হয়।", "An NID number has 10, 13 or 17 digits."));
    }

    const district = (form.get("district") as string | null) ?? "";
    const bloodGroup = (form.get("blood_group") as string | null) ?? "";
    const profession = (form.get("profession") as string | null) ?? "";
    const knownRoles = new Set<string>(memberRoles.map((r) => r.id));

    const fields = {
      full_name: fullName,
      full_name_en: optionalText(form, "full_name_en", 120),
      phone,
      district: districts.some((d) => d.id === district) ? district : null,
      blood_group: (bloodGroups as readonly string[]).includes(bloodGroup) ? bloodGroup : null,
      profession: isProfession(profession) ? profession : null,
      interests: form
        .getAll("roles")
        .map(String)
        .filter((id, index, all) => knownRoles.has(id) && all.indexOf(id) === index),
      nid,
      address: optionalText(form, "address", 500),
      photo_url: ownPhotoUrl((form.get("photo_url") as string | null)?.trim() || null, user.id, lang),
    };

    const { data: existing } = await supabase
      .from("members")
      .select("photo_url")
      .eq("id", user.id)
      .maybeSingle();

    const { error } = existing
      ? await supabase.from("members").update(fields).eq("id", user.id)
      : await supabase.from("members").insert({ id: user.id, ...fields });
    if (error) {
      console.error("[members] save profile:", error.message);
      return fail(say(lang, "প্রোফাইল সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।", "Could not save your profile. Please try again."));
    }

    // A replaced photo is no longer on any card.
    const oldPhoto = existing?.photo_url as string | null | undefined;
    if (oldPhoto && oldPhoto !== fields.photo_url) {
      const marker = `/object/public/${MEMBER_PHOTO_BUCKET}/`;
      const path = oldPhoto.split(marker)[1];
      if (path?.startsWith(`${user.id}/`)) {
        await supabase.storage.from(MEMBER_PHOTO_BUCKET).remove([path]);
      }
    }

    return ok();
  });
}

const paymentErrors: Record<string, [string, string]> = {
  P0001: ["আগে আপনার সদস্য প্রোফাইল পূরণ করুন।", "Complete your member profile first."],
  P0002: ["আপনার একটি পেমেন্ট এখনো যাচাইয়ের অপেক্ষায় আছে।", "A payment of yours is still waiting to be verified."],
  P0003: ["আজীবন সদস্যপদ নবায়ন করতে হয় না।", "A lifetime membership needs no renewal."],
  "23505": [
    "এই ট্রানজেকশন আইডি আগেই জমা দেওয়া হয়েছে।",
    "This transaction ID has already been submitted.",
  ],
};

/** Sends a Bangla QR payment for an admin to verify. */
export async function submitMemberPayment(form: FormData): Promise<ActionResult> {
  const lang = langOf(form);
  return guarded(async () => {
    const { supabase, user } = await signedInUser();
    if (!user) return fail(say(lang, "আপনি লগইন করা নেই।", "You are not signed in."));

    const plan = enumField(form, "plan", paidPlans, "general");
    const months = intField(form, "months", 0);
    const amount = intField(form, "amount", 0);
    const trxId = ((form.get("trx_id") as string | null) ?? "").trim().replace(/\s+/g, "");
    const screenshot = ((form.get("screenshot_path") as string | null) ?? "").trim();

    if (plan === "general" && (months < 1 || months > 12)) {
      return fail(say(lang, "কত মাসের ফি দিচ্ছেন তা বেছে নিন।", "Choose how many months you are paying for."));
    }
    if (plan === "lifetime" && amount < 1) {
      return fail(say(lang, "অনুদানের পরিমাণ লিখুন।", "Enter the amount you donated."));
    }
    if (!/^[A-Za-z0-9-]{4,40}$/.test(trxId)) {
      return fail(say(lang, "সঠিক ট্রানজেকশন আইডি দিন।", "Enter the transaction ID exactly as shown."));
    }
    if (!screenshot || !screenshot.startsWith(`${user.id}/`)) {
      return fail(say(lang, "পেমেন্টের স্ক্রিনশট যোগ করুন।", "Add a screenshot of the payment."));
    }

    const { error } = await supabase.rpc("submit_member_payment", {
      p_plan: plan,
      p_months: plan === "general" ? months : null,
      p_amount: plan === "lifetime" ? amount : null,
      p_method: enumField(form, "method", paymentMethods, "other"),
      p_paid_from: optionalText(form, "paid_from", 40),
      p_trx_id: trxId,
      p_screenshot_path: screenshot,
    });

    if (error) {
      const known = error.code ? paymentErrors[error.code] : undefined;
      if (known) return fail(lang === "en" ? known[1] : known[0]);
      console.error("[members] submit payment:", error.code, error.message);
      return fail(say(lang, "পেমেন্ট জমা দেওয়া যায়নি। আবার চেষ্টা করুন।", "Could not submit the payment. Please try again."));
    }
    return ok();
  });
}

/** Lets a member withdraw a screenshot they uploaded but never submitted. */
export async function discardPaymentScreenshot(path: string): Promise<ActionResult> {
  const { supabase, user } = await signedInUser();
  // Someone else's path is simply ignored; the storage policy would refuse it.
  if (!user || !path.startsWith(`${user.id}/`)) return ok();
  await supabase.storage.from(MEMBER_PAYMENT_BUCKET).remove([path]);
  return ok();
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------

const adminErrors: Record<string, string> = {
  P0001: "সদস্য বা পেমেন্টটি পাওয়া যায়নি।",
  P0002: "এই পেমেন্ট আগেই যাচাই করা হয়েছে।",
  "42501": "আপনার অনুমতি নেই।",
};

function adminError(error: { code?: string; message: string }) {
  console.error("[members admin]", error.code, error.message);
  return fail((error.code && adminErrors[error.code]) || "কাজটি করা যায়নি। আবার চেষ্টা করুন।");
}

export async function approveMemberPayment(paymentId: string): Promise<ActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return fail(auth.error);
  if (!UUID.test(paymentId)) return fail("পেমেন্টটি পাওয়া যায়নি।");

  const { error } = await auth.supabase.rpc("approve_member_payment", { p_payment: paymentId });
  return error ? adminError(error) : ok();
}

export async function rejectMemberPayment(paymentId: string, reason: string): Promise<ActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return fail(auth.error);
  if (!UUID.test(paymentId)) return fail("পেমেন্টটি পাওয়া যায়নি।");

  const { error } = await auth.supabase.rpc("reject_member_payment", {
    p_payment: paymentId,
    p_reason: reason.trim().slice(0, 500),
  });
  return error ? adminError(error) : ok();
}

/** A lost card: a new QR code, so the old card stops verifying. */
export async function reissueMemberCard(memberId: string): Promise<ActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return fail(auth.error);
  if (!UUID.test(memberId)) return fail("সদস্য পাওয়া যায়নি।");

  const { error } = await auth.supabase.rpc("admin_reissue_member_card", { p_member: memberId });
  return error ? adminError(error) : ok();
}

/** Designation, and plan/expiry for a payment taken outside the site. */
export async function adminUpdateMember(form: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const auth = await requireAdmin();
    if (!auth.ok) return fail(auth.error);

    const id = (form.get("id") as string | null) ?? "";
    if (!UUID.test(id)) return fail("সদস্যটি পাওয়া যায়নি।");

    const plan = enumField(form, "plan", memberPlans, "free");
    const expires = ((form.get("expires_at") as string | null) ?? "").trim();
    if (plan === "general" && !/^\d{4}-\d{2}-\d{2}$/.test(expires)) {
      throw new FieldError("সাধারণ সদস্যপদের মেয়াদ শেষের তারিখ দিন।");
    }

    const { error } = await auth.supabase.rpc("admin_update_member", {
      p_member: id,
      p_plan: plan,
      // End of that day in Dhaka, so "valid until 31 Dec" holds all of the 31st.
      p_expires_at: plan === "general" ? `${expires}T23:59:59+06:00` : null,
      p_designation: optionalText(form, "designation", 80, "পদবি"),
      p_designation_en: optionalText(form, "designation_en", 80, "ইংরেজি পদবি"),
    });
    return error ? adminError(error) : ok();
  });
}

export async function updateMembershipSettings(form: FormData): Promise<ActionResult> {
  return guarded(async () => {
    const auth = await requireAdmin();
    if (!auth.ok) return fail(auth.error);

    const fee = (key: string, label: string, min: number) => {
      const value = intField(form, key, -1);
      if (value < min || value > 1_000_000) throw new FieldError(`${label} সঠিক নয়।`);
      return value;
    };

    const { error } = await auth.supabase
      .from("membership_settings")
      .update({
        admission_fee: fee("admission_fee", "ভর্তি ফি", 0),
        monthly_fee: fee("monthly_fee", "মাসিক ফি", 1),
        yearly_fee: fee("yearly_fee", "বার্ষিক ফি", 1),
        qr_image_url: urlField(form, "qr_image_url", "QR ছবি"),
        pay_to_name: optionalText(form, "pay_to_name", 120, "অ্যাকাউন্টের নাম"),
        pay_to_number: optionalText(form, "pay_to_number", 60, "অ্যাকাউন্ট নম্বর"),
        instructions: optionalText(form, "instructions", 2000, "নির্দেশনা"),
        instructions_en: optionalText(form, "instructions_en", 2000, "ইংরেজি নির্দেশনা"),
        updated_at: new Date().toISOString(),
      })
      .eq("id", true);
    if (error) return adminError(error);

    refreshPublicSite(contentTags.membership);
    return ok();
  });
}
