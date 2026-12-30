import { OutreachDashboard } from "@/components/admin/members/outreach/OutreachDashboard";
import { getAllMembers, parseMemberFilters } from "@/lib/content/members";
import { getContactSummaries, getSavedSegments, requestTime } from "@/lib/content/outreach";
import { getAdminLocale } from "@/lib/i18n/admin-server";
import { parseContactFilter } from "@/lib/types/outreach";

const failed = { bn: "সদস্যদের তালিকা পড়া যায়নি।", en: "The member list could not be read." };

/** Who to call or message, and what came of it. The site sends nothing itself. */
export default async function OutreachPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, locale] = await Promise.all([searchParams, getAdminLocale()]);
  const [list, contacts, segments] = await Promise.all([getAllMembers(), getContactSummaries(), getSavedSegments()]);
  if (!list.ok) return <p className="rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{failed[locale]}</p>;

  return (
    <OutreachDashboard
      locale={locale}
      filters={parseMemberFilters(params)}
      contact={parseContactFilter(params.contact)}
      requestedPage={Number(params.page)}
      members={list.members}
      contacts={contacts}
      segments={segments}
      now={requestTime()}
    />
  );
}
