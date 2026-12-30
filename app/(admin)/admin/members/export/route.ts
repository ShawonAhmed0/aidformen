import { requireAdmin } from "@/lib/actions/shared";
import { filterMembers, getAllMembers, parseMemberFilters } from "@/lib/content/members";
import { getContactSummaries } from "@/lib/content/outreach";
import { getAdminLocale } from "@/lib/i18n/admin-server";
import { dhakaToday } from "@/lib/members/growth";
import { cell, csvResponse, digitsCell } from "@/lib/reports/csv";
import { addSheet, newWorkbook, xlsxResponse } from "@/lib/reports/workbook";
import {
  districtLabel,
  districts,
  memberPlans,
  memberTagLabels,
  planLabels,
  professionLabel,
  roleLabel,
  standingLabels,
} from "@/lib/types/members";
import { matchesContact, parseContactFilter } from "@/lib/types/outreach";

const headers = {
  bn: [
    "সদস্য নম্বর",
    "নাম",
    "ইংরেজি নাম",
    "সদস্যপদ",
    "অবস্থা",
    "মেয়াদ",
    "জেলা",
    "রক্তের গ্রুপ",
    "পেশা",
    "যেভাবে যুক্ত হতে চান",
    "ট্যাগ",
    "পদবি",
    "মোবাইল",
    "ইমেইল",
    "নিবন্ধন",
    "সদস্য হয়েছেন",
    "পেমেন্ট যাচাই বাকি",
  ],
  en: [
    "Member ID",
    "Name",
    "Name (English)",
    "Plan",
    "Status",
    "Valid until",
    "District",
    "Blood group",
    "Profession",
    "Involvement",
    "Tags",
    "Designation",
    "Mobile",
    "Email",
    "Registered",
    "Member since",
    "Payment to check",
  ],
};

const sheets = {
  bn: { members: "সদস্য", byDistrict: "জেলা অনুযায়ী", byPlan: "সদস্যপদ অনুযায়ী", district: "জেলা", plan: "সদস্যপদ", count: "সদস্য", none: "জেলা দেওয়া নেই" },
  en: { members: "Members", byDistrict: "By district", byPlan: "By plan", district: "District", plan: "Plan", count: "Members", none: "No district given" },
};

const yes = { bn: "হ্যাঁ", en: "Yes" };
const newLabel = { bn: "নতুন (৩০ দিন)", en: "New (30 days)" };
/** The mobile column, kept as text so Excel doesn't drop its leading 0. */
const PHONE_COLUMN = headers.en.indexOf("Mobile");

/**
 * The member list as CSV or Excel (`?format=xlsx`), with the page's filters.
 * NID and address are left out on purpose: an exported file is easily
 * forwarded, and neither is needed to contact or count members.
 */
export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return new Response(auth.error, { status: 403 });

  const locale = await getAdminLocale();
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const result = await getAllMembers();
  if (!result.ok) return new Response("Could not load the members.", { status: 503 });

  // Oldest first, the way a register reads.
  let rows = filterMembers(result.members, parseMemberFilters(params)).reverse();

  // The re-contact page's call list: its last-contact filter, and nobody who
  // asked to be left alone.
  const calls = params.list === "calls";
  if (calls) {
    const contact = parseContactFilter(params.contact);
    const contacts = contact ? await getContactSummaries() : new Map();
    if (!contacts) return new Response("Could not load the contact log.", { status: 503 });
    rows = rows.filter((m) => !m.do_not_contact && matchesContact(contact, contacts.get(m.id), dhakaToday()));
  }
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" });
  const date = (iso: string | null) => (iso ? day.format(new Date(iso)) : "");

  const values = rows.map((m) => [
    m.member_code,
    m.full_name,
    m.full_name_en,
    planLabels[m.plan][locale],
    standingLabels[m.standing][locale],
    m.plan === "general" ? date(m.expires_at) : "",
    districtLabel(m.district, locale),
    m.blood_group,
    professionLabel(m.profession, locale, m.profession_other),
    (m.interests ?? []).map((id) => roleLabel(id, locale)).join(", "),
    [...(m.isNew ? [newLabel[locale]] : []), ...m.tags.map((tag) => memberTagLabels[tag][locale])].join(", "),
    locale === "en" ? m.designation_en || m.designation : m.designation,
    m.phone,
    m.email,
    date(m.created_at),
    date(m.joined_at),
    m.pendingPayment ? yes[locale] : "",
  ]);

  const stamp = day.format(new Date());
  if (params.format === "xlsx") {
    const s = sheets[locale];
    const workbook = newWorkbook();
    addSheet(workbook, s.members, headers[locale], values, [16, 26, 24, 22, 12, 12, 16, 10, 22, 40, 30, 20, 14, 28, 12, 12, 12]);

    const byDistrict = new Map<string, number>();
    for (const m of rows) byDistrict.set(m.district ?? "", (byDistrict.get(m.district ?? "") ?? 0) + 1);
    addSheet(
      workbook,
      s.byDistrict,
      [s.district, s.count],
      [...districts.map((d) => d.id as string), ""]
        .map((id) => [id ? districtLabel(id, locale) : s.none, byDistrict.get(id) ?? 0] as [string | null, number])
        .filter(([, n]) => n > 0)
        .sort((a, b) => b[1] - a[1]),
      [22, 10]
    );
    addSheet(
      workbook,
      s.byPlan,
      [s.plan, s.count],
      memberPlans.map((plan) => [planLabels[plan][locale], rows.filter((m) => m.plan === plan).length]),
      [26, 10]
    );
    return xlsxResponse(workbook, `members-${stamp}.xlsx`);
  }

  const lines = [
    headers[locale].map(cell).join(","),
    ...values.map((row) =>
      row
        .map((value, index) => (index === PHONE_COLUMN ? digitsCell(value as string) : cell(value)))
        .join(",")
    ),
  ];

  return csvResponse(lines, `${calls ? "call-list" : "members"}-${stamp}.csv`);
}
