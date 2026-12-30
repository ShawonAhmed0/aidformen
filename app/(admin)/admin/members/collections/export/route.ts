import { requireAdmin } from "@/lib/actions/shared";
import { getCollectionPayments } from "@/lib/content/outreach";
import { getAdminLocale } from "@/lib/i18n/admin-server";
import { parseCollectionFilters } from "@/lib/members/collections";
import { cell, csvResponse, digitsCell } from "@/lib/reports/csv";
import { paymentMethodLabels, planLabels } from "@/lib/types/members";

const headers = {
  bn: ["সময় (ঢাকা)", "সদস্য নম্বর", "নাম", "ফোন", "সদস্যপদ", "মাস", "ভর্তি ফি সহ", "মাধ্যম", "TrxID", "টাকা", "অবস্থা"],
  en: ["Sent (Dhaka)", "Member ID", "Name", "Phone", "Membership", "Months", "With admission", "Method", "TrxID", "Taka", "Status"],
};
const PHONE = 3;
const status = {
  bn: { pending: "যাচাই বাকি", approved: "গৃহীত", rejected: "ফেরত" },
  en: { pending: "To check", approved: "Accepted", rejected: "Returned" },
};
const yes = { bn: "হ্যাঁ", en: "Yes" };
const failed = { bn: "পেমেন্টের তালিকা পড়া যায়নি।", en: "The payments could not be read." };

/** Every payment the collections page's filters cover, past the number it lists. */
export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return new Response(auth.error, { status: 403 });

  const locale = await getAdminLocale();
  const filters = parseCollectionFilters(Object.fromEntries(new URL(request.url).searchParams));
  const payments = await getCollectionPayments(filters, { all: true });
  if (!payments) return new Response(failed[locale], { status: 503 });

  // Sortable in a spreadsheet, whatever the admin's language: 2026-12-28 23:30.
  const stamp = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Dhaka" });
  const lines = [
    headers[locale].map(cell).join(","),
    ...payments.map((p) =>
      [
        stamp.format(new Date(p.created_at)),
        p.member?.member_code,
        p.member?.full_name,
        p.member?.phone,
        planLabels[p.plan][locale],
        p.months,
        p.admission ? yes[locale] : "",
        paymentMethodLabels[p.method][locale],
        p.trx_id,
        p.amount,
        status[locale][p.status],
      ]
        .map((value, i) => (i === PHONE ? digitsCell(value as string | undefined) : cell(value)))
        .join(",")
    ),
  ];
  return csvResponse(lines, `collections-${filters.day || filters.to}.csv`);
}
