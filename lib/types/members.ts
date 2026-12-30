/**
 * Membership: plans, the fixed lists a profile picks from, and the rules the
 * pages share. The database (migration 0024) is the authority on prices and
 * on who may change what; these mirror it for display and early validation.
 */

export const memberPlans = ["free", "general", "lifetime"] as const;
export type MemberPlan = (typeof memberPlans)[number];

export const paidPlans = ["general", "lifetime"] as const;
export type PaidPlan = (typeof paidPlans)[number];

/**
 * "Primary member" is the client's name for the plan stored as `free` (Dec
 * 2026); the id, ?plan=free and /membership/free are unchanged.
 */
export const planLabels: Record<MemberPlan, { bn: string; en: string }> = {
  free: { bn: "প্রাথমিক সদস্য", en: "Primary member" },
  general: { bn: "সাধারণ সদস্য", en: "General member" },
  lifetime: { bn: "আজীবন / দাতা সদস্য", en: "Lifetime / donor member" },
};

export const paymentMethods = ["bkash", "nagad", "rocket", "upay", "bank", "other"] as const;
export type PaymentMethod = (typeof paymentMethods)[number];

export const paymentMethodLabels: Record<PaymentMethod, { bn: string; en: string }> = {
  bkash: { bn: "বিকাশ", en: "bKash" },
  nagad: { bn: "নগদ", en: "Nagad" },
  rocket: { bn: "রকেট", en: "Rocket" },
  upay: { bn: "উপায়", en: "Upay" },
  bank: { bn: "ব্যাংক অ্যাপ", en: "Bank app" },
  other: { bn: "অন্যান্য", en: "Other" },
};

export const paymentStatuses = ["pending", "approved", "rejected"] as const;
export type PaymentStatus = (typeof paymentStatuses)[number];

export const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export type BloodGroup = (typeof bloodGroups)[number];

/** All 64 districts. Ids are stored; the database only checks their shape. */
export const districts = [
  // Dhaka
  { id: "dhaka", bn: "ঢাকা", en: "Dhaka" },
  { id: "faridpur", bn: "ফরিদপুর", en: "Faridpur" },
  { id: "gazipur", bn: "গাজীপুর", en: "Gazipur" },
  { id: "gopalganj", bn: "গোপালগঞ্জ", en: "Gopalganj" },
  { id: "kishoreganj", bn: "কিশোরগঞ্জ", en: "Kishoreganj" },
  { id: "madaripur", bn: "মাদারীপুর", en: "Madaripur" },
  { id: "manikganj", bn: "মানিকগঞ্জ", en: "Manikganj" },
  { id: "munshiganj", bn: "মুন্সীগঞ্জ", en: "Munshiganj" },
  { id: "narayanganj", bn: "নারায়ণগঞ্জ", en: "Narayanganj" },
  { id: "narsingdi", bn: "নরসিংদী", en: "Narsingdi" },
  { id: "rajbari", bn: "রাজবাড়ী", en: "Rajbari" },
  { id: "shariatpur", bn: "শরীয়তপুর", en: "Shariatpur" },
  { id: "tangail", bn: "টাঙ্গাইল", en: "Tangail" },
  // Chattogram
  { id: "bandarban", bn: "বান্দরবান", en: "Bandarban" },
  { id: "brahmanbaria", bn: "ব্রাহ্মণবাড়িয়া", en: "Brahmanbaria" },
  { id: "chandpur", bn: "চাঁদপুর", en: "Chandpur" },
  { id: "chattogram", bn: "চট্টগ্রাম", en: "Chattogram" },
  { id: "cumilla", bn: "কুমিল্লা", en: "Cumilla" },
  { id: "coxsbazar", bn: "কক্সবাজার", en: "Cox's Bazar" },
  { id: "feni", bn: "ফেনী", en: "Feni" },
  { id: "khagrachhari", bn: "খাগড়াছড়ি", en: "Khagrachhari" },
  { id: "lakshmipur", bn: "লক্ষ্মীপুর", en: "Lakshmipur" },
  { id: "noakhali", bn: "নোয়াখালী", en: "Noakhali" },
  { id: "rangamati", bn: "রাঙ্গামাটি", en: "Rangamati" },
  // Rajshahi
  { id: "bogura", bn: "বগুড়া", en: "Bogura" },
  { id: "joypurhat", bn: "জয়পুরহাট", en: "Joypurhat" },
  { id: "naogaon", bn: "নওগাঁ", en: "Naogaon" },
  { id: "natore", bn: "নাটোর", en: "Natore" },
  { id: "chapainawabganj", bn: "চাঁপাইনবাবগঞ্জ", en: "Chapainawabganj" },
  { id: "pabna", bn: "পাবনা", en: "Pabna" },
  { id: "rajshahi", bn: "রাজশাহী", en: "Rajshahi" },
  { id: "sirajganj", bn: "সিরাজগঞ্জ", en: "Sirajganj" },
  // Khulna
  { id: "bagerhat", bn: "বাগেরহাট", en: "Bagerhat" },
  { id: "chuadanga", bn: "চুয়াডাঙ্গা", en: "Chuadanga" },
  { id: "jashore", bn: "যশোর", en: "Jashore" },
  { id: "jhenaidah", bn: "ঝিনাইদহ", en: "Jhenaidah" },
  { id: "khulna", bn: "খুলনা", en: "Khulna" },
  { id: "kushtia", bn: "কুষ্টিয়া", en: "Kushtia" },
  { id: "magura", bn: "মাগুরা", en: "Magura" },
  { id: "meherpur", bn: "মেহেরপুর", en: "Meherpur" },
  { id: "narail", bn: "নড়াইল", en: "Narail" },
  { id: "satkhira", bn: "সাতক্ষীরা", en: "Satkhira" },
  // Barishal
  { id: "barguna", bn: "বরগুনা", en: "Barguna" },
  { id: "barishal", bn: "বরিশাল", en: "Barishal" },
  { id: "bhola", bn: "ভোলা", en: "Bhola" },
  { id: "jhalokati", bn: "ঝালকাঠি", en: "Jhalokati" },
  { id: "patuakhali", bn: "পটুয়াখালী", en: "Patuakhali" },
  { id: "pirojpur", bn: "পিরোজপুর", en: "Pirojpur" },
  // Sylhet
  { id: "habiganj", bn: "হবিগঞ্জ", en: "Habiganj" },
  { id: "moulvibazar", bn: "মৌলভীবাজার", en: "Moulvibazar" },
  { id: "sunamganj", bn: "সুনামগঞ্জ", en: "Sunamganj" },
  { id: "sylhet", bn: "সিলেট", en: "Sylhet" },
  // Rangpur
  { id: "dinajpur", bn: "দিনাজপুর", en: "Dinajpur" },
  { id: "gaibandha", bn: "গাইবান্ধা", en: "Gaibandha" },
  { id: "kurigram", bn: "কুড়িগ্রাম", en: "Kurigram" },
  { id: "lalmonirhat", bn: "লালমনিরহাট", en: "Lalmonirhat" },
  { id: "nilphamari", bn: "নীলফামারী", en: "Nilphamari" },
  { id: "panchagarh", bn: "পঞ্চগড়", en: "Panchagarh" },
  { id: "rangpur", bn: "রংপুর", en: "Rangpur" },
  { id: "thakurgaon", bn: "ঠাকুরগাঁও", en: "Thakurgaon" },
  // Mymensingh
  { id: "jamalpur", bn: "জামালপুর", en: "Jamalpur" },
  { id: "mymensingh", bn: "ময়মনসিংহ", en: "Mymensingh" },
  { id: "netrokona", bn: "নেত্রকোনা", en: "Netrokona" },
  { id: "sherpur", bn: "শেরপুর", en: "Sherpur" },
] as const;

export type DistrictId = (typeof districts)[number]["id"];

/**
 * What a member does. Ids are stored and the database checks only their
 * shape, so labels and the list itself can change freely. "Victim" from the
 * client's draft list is left out on purpose: people in a case are helped
 * through the chatbot intake and the Problem feed, not ranked as members.
 */
export const professions = [
  { id: "journalist", bn: "সাংবাদিক", en: "Journalist" },
  { id: "researcher", bn: "গবেষক / শিক্ষাবিদ", en: "Researcher / academic" },
  { id: "lawyer", bn: "আইনজীবী", en: "Lawyer" },
  { id: "doctor", bn: "চিকিৎসক / মনোবিজ্ঞানী", en: "Doctor / psychologist" },
  { id: "business", bn: "ব্যবসা / কর্পোরেট", en: "Business / corporate" },
  { id: "student", bn: "শিক্ষার্থী", en: "Student" },
  { id: "other", bn: "অন্যান্য", en: "Other" },
] as const;

export type ProfessionId = (typeof professions)[number]["id"];

export function isProfession(id: string | null | undefined): id is ProfessionId {
  return professions.some((p) => p.id === id);
}

/** With "Other", what the member wrote follows the label: "Other: Teacher". */
export function professionLabel(
  id: string | null | undefined,
  locale: "bn" | "en",
  other?: string | null
): string | null {
  if (!id) return null;
  const label = professions.find((p) => p.id === id)?.[locale] ?? id;
  return id === "other" && other ? `${label}: ${other}` : label;
}

export const PROFESSION_OTHER_MAX = 80;

/**
 * How a member would like to be involved (several may be chosen). Stored in
 * the `interests` column; ids are stored, so rename labels freely but keep ids.
 */
export const memberRoles = [
  { id: "general_member", bn: "সাধারণ সদস্য", en: "General member" },
  { id: "advisor", bn: "উপদেষ্টা", en: "Advisor" },
  { id: "volunteer", bn: "টিম সদস্য / স্বেচ্ছাসেবক", en: "Team member / volunteer" },
  { id: "media_support", bn: "সাংবাদিকতা / মিডিয়া সহায়তা", en: "Journalism / media support" },
  { id: "research_support", bn: "গবেষণা সহায়তা", en: "Research support" },
  { id: "legal_support", bn: "আইনি সহায়তা", en: "Legal support" },
  { id: "writer", bn: "লেখক / কনটেন্ট সহায়তা", en: "Writer / content contributor" },
  { id: "donor", bn: "দাতা", en: "Donor" },
] as const;

export type MemberRoleId = (typeof memberRoles)[number]["id"];

export function districtLabel(id: string | null | undefined, locale: "bn" | "en"): string | null {
  if (!id) return null;
  return districts.find((d) => d.id === id)?.[locale] ?? id;
}

export function roleLabel(id: string, locale: "bn" | "en"): string {
  return memberRoles.find((r) => r.id === id)?.[locale] ?? id;
}

/**
 * Automatic tags, worked out from profession and roles on every read and
 * never stored, so they follow any change to the profile.
 *
 * - researcher: by profession, whatever role was chosen.
 * - media_lead: a journalist who wants to do more than be a general member.
 * - priority: a would-be advisor, volunteer or donor (the follow-up list).
 */
export const memberTagIds = ["priority", "media_lead", "researcher"] as const;
export type MemberTag = (typeof memberTagIds)[number];

export const memberTagLabels: Record<MemberTag, { bn: string; en: string }> = {
  priority: { bn: "অগ্রাধিকার ফলো-আপ", en: "Priority follow-up" },
  media_lead: { bn: "মিডিয়া লিড", en: "Media lead" },
  researcher: { bn: "গবেষক", en: "Researcher" },
};

const PRIORITY_ROLES: readonly string[] = ["advisor", "volunteer", "donor"];

export function memberTags(member: Pick<MemberRow, "profession" | "interests">): MemberTag[] {
  const roles = member.interests ?? [];
  const tags: MemberTag[] = [];
  if (roles.some((r) => PRIORITY_ROLES.includes(r))) tags.push("priority");
  if (member.profession === "journalist" && roles.some((r) => r !== "general_member")) tags.push("media_lead");
  if (member.profession === "researcher") tags.push("researcher");
  return tags;
}

/** "New" is a rolling window, not a calendar month. */
export const NEW_MEMBER_DAYS = 30;

export function newSince(now: number = Date.now()) {
  return new Date(now - NEW_MEMBER_DAYS * 86_400_000);
}

export function isNewMember(member: Pick<MemberRow, "created_at">, now: number = Date.now()) {
  return new Date(member.created_at).getTime() >= newSince(now).getTime();
}

/** The district list in the reader's alphabetical order. */
export function sortedDistricts(locale: "bn" | "en") {
  const collator = new Intl.Collator(locale === "bn" ? "bn" : "en");
  return [...districts].sort((a, b) => collator.compare(a[locale], b[locale]));
}

/**
 * Bangladeshi mobile numbers in the one form the database accepts,
 * 01XXXXXXXXX. Takes +880…, 880…, spaces, dashes and Bengali digits.
 */
export function normalizeBdPhone(input: string): string | null {
  const ascii = input.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
  let digits = ascii.replace(/[^\d]/g, "");
  if (digits.startsWith("880")) digits = digits.slice(2);
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

export function normalizeNid(input: string): string | null {
  const digits = input
    .replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)))
    .replace(/[^\d]/g, "");
  return /^(\d{10}|\d{13}|\d{17})$/.test(digits) ? digits : null;
}

export type MembershipSettings = {
  admission_fee: number;
  monthly_fee: number;
  yearly_fee: number;
  qr_image_url: string | null;
  pay_to_name: string | null;
  pay_to_number: string | null;
  instructions: string | null;
  instructions_en: string | null;
};

/** Used when the settings row can't be read, so the pages still render. */
export const defaultMembershipSettings: MembershipSettings = {
  admission_fee: 100,
  monthly_fee: 50,
  yearly_fee: 500,
  qr_image_url: null,
  pay_to_name: null,
  pay_to_number: null,
  instructions: null,
  instructions_en: null,
};

export type MemberRow = {
  id: string;
  full_name: string;
  full_name_en: string | null;
  phone: string;
  email: string | null;
  district: string | null;
  blood_group: string | null;
  profession: string | null;
  /** Typed by the member when `profession` is "other" (migration 0029). */
  profession_other: string | null;
  /** The chosen member roles (memberRoles ids); the column predates the list. */
  interests: string[] | null;
  nid: string | null;
  address: string | null;
  /** What they wrote under "Comments" on the join form (migration 0034). */
  remarks?: string | null;
  photo_url: string | null;
  /** Which document the uploaded identity photo is (migration 0028). */
  id_document_type: IdDocumentType | null;
  /** Path in the private member-documents bucket; opened by signed link. */
  id_document_path: string | null;
  plan: MemberPlan;
  expires_at: string | null;
  member_no: number | null;
  member_code: string | null;
  designation: string | null;
  designation_en: string | null;
  joined_at: string | null;
  /** Asked not to be called or messaged (migration 0035). */
  do_not_contact?: boolean;
  /** Printed in the ID card's QR; resolves through verify_member_card(). */
  verify_token: string;
  created_at: string;
  updated_at: string;
};

/** What verify_member_card() returns: the card's printed fields, nothing private. */
export type VerifiedCard = Pick<
  MemberRow,
  | "member_code"
  | "full_name"
  | "full_name_en"
  | "photo_url"
  | "designation"
  | "designation_en"
  | "district"
  | "blood_group"
  | "plan"
  | "expires_at"
>;

export const VERIFY_TOKEN_PATTERN = /^[0-9a-f]{16}$/;

/** Short, so the card's QR stays sparse and scans from a worn print. */
export function memberVerifyPath(locale: "bn" | "en", token: string) {
  return `/${locale}/v/${token}`;
}

export type PaymentRow = {
  id: string;
  member_id: string;
  plan: PaidPlan;
  months: number | null;
  admission: boolean;
  amount: number;
  method: PaymentMethod;
  paid_from: string | null;
  trx_id: string;
  screenshot_path: string | null;
  status: PaymentStatus;
  reject_reason: string | null;
  /** The admin who decided it; only admin reads turn it into a name. */
  reviewed_by?: string | null;
  reviewed_at: string | null;
  created_at: string;
};

/**
 * Where a membership stands today. Derived, never stored: a general
 * membership simply lapses when its date passes.
 */
export type MemberStanding = "free" | "active" | "expired" | "lifetime";

export function memberStanding(
  member: Pick<MemberRow, "plan" | "expires_at">,
  now: number = Date.now()
): MemberStanding {
  if (member.plan === "lifetime") return "lifetime";
  if (member.plan === "general") {
    return member.expires_at && new Date(member.expires_at).getTime() > now ? "active" : "expired";
  }
  return "free";
}

/** Reminders start this many days before a general membership ends. */
export const RENEWAL_WINDOW_DAYS = 30;

/** A general membership that ends within the renewal window. */
export function isExpiringSoon(
  member: Pick<MemberRow, "plan" | "expires_at">,
  now: number = Date.now()
) {
  if (member.plan !== "general" || !member.expires_at) return false;
  const left = new Date(member.expires_at).getTime() - now;
  return left > 0 && left <= RENEWAL_WINDOW_DAYS * 86_400_000;
}

/**
 * A free account is opened without a photo, proof of identity, blood group or
 * profession; all four are needed before its first payment, which is what
 * leads to an ID card. Someone who already has a member ID is never held up,
 * so renewals always go through.
 */
export function needsCardDetails(
  member: Pick<MemberRow, "member_code" | "photo_url" | "profession" | "blood_group" | "id_document_path">
) {
  return !member.member_code && !(member.photo_url && member.profession && member.blood_group && member.id_document_path);
}

/** A card is issued to members who have an ID and are in good standing. */
export function hasIdCard(member: Pick<MemberRow, "plan" | "expires_at" | "member_code">) {
  const standing = memberStanding(member);
  return Boolean(member.member_code) && (standing === "active" || standing === "lifetime");
}

export const standingLabels: Record<MemberStanding, { bn: string; en: string }> = {
  free: { bn: "প্রাথমিক", en: "Primary" },
  active: { bn: "সক্রিয়", en: "Active" },
  expired: { bn: "মেয়াদ শেষ", en: "Expired" },
  lifetime: { bn: "আজীবন", en: "Lifetime" },
};

/**
 * What a general plan costs, for display. submit_member_payment prices it
 * again in the database and that figure is the one stored.
 */
export function generalPlanAmount(
  settings: Pick<MembershipSettings, "admission_fee" | "monthly_fee" | "yearly_fee">,
  months: number,
  withAdmission: boolean
) {
  const dues = months === 12 ? settings.yearly_fee : settings.monthly_fee * months;
  return dues + (withAdmission ? settings.admission_fee : 0);
}

/** Paths under each member's own folder, which the storage policies check. */
export const MEMBER_PHOTO_BUCKET = "member-photos";
export const MEMBER_PAYMENT_BUCKET = "member-payments";
/** Identity documents: private, never on the card, never exported. */
export const MEMBER_DOCUMENT_BUCKET = "member-documents";

export const idDocumentTypes = ["nid", "passport", "birth_certificate"] as const;
export type IdDocumentType = (typeof idDocumentTypes)[number];

export const idDocumentLabels: Record<IdDocumentType, { bn: string; en: string }> = {
  nid: { bn: "জাতীয় পরিচয়পত্র (NID)", en: "National ID (NID)" },
  passport: { bn: "পাসপোর্ট", en: "Passport" },
  birth_certificate: { bn: "জন্ম নিবন্ধন সনদ", en: "Birth certificate" },
};

export const isIdDocumentType = (value: string): value is IdDocumentType =>
  (idDocumentTypes as readonly string[]).includes(value);

/** bKash and other apps print 8–12 letters and digits; the database allows 4–40. */
export const TRX_ID_PATTERN = /^[A-Za-z0-9-]{4,40}$/;
