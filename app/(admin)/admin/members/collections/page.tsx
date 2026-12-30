import { CollectionsDashboard } from "@/components/admin/members/CollectionsDashboard";
import { getMembershipSettings } from "@/lib/content/members";
import {
  COLLECTION_LIST_LIMIT,
  getCollectionPayments,
  getPaymentDays,
  getRenewalCounts,
  getWaitingPayments,
} from "@/lib/content/outreach";
import { getAdminLocale } from "@/lib/i18n/admin-server";
import { parseCollectionFilters } from "@/lib/members/collections";

/** What came in each day, by the day the member sent it. */
export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, locale] = await Promise.all([searchParams, getAdminLocale()]);
  const filters = parseCollectionFilters(params);
  const [dayRows, payments, waiting, renewals, fees] = await Promise.all([
    getPaymentDays(filters.to),
    getCollectionPayments(filters),
    getWaitingPayments(),
    getRenewalCounts(),
    getMembershipSettings(),
  ]);

  return (
    <CollectionsDashboard
      locale={locale}
      filters={filters}
      dayRows={dayRows}
      payments={payments}
      limit={COLLECTION_LIST_LIMIT}
      waiting={waiting}
      renewals={renewals}
      fees={fees}
    />
  );
}
