import { MembersDashboard } from "@/components/admin/members/MembersDashboard";
import { getAllMembers, getMemberGrowth, getPaymentQueue, parseMemberFilters } from "@/lib/content/members";
import { getAdminLocale } from "@/lib/i18n/admin-server";

const copy = {
  bn: { title: "সদস্য তালিকা", failed: "সদস্য তালিকা পড়া যায়নি। মাইগ্রেশন 0024 চালানো হয়েছে কি?" },
  en: { title: "Members", failed: "Could not read the members. Has migration 0024 been run?" },
};

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, locale] = await Promise.all([searchParams, getAdminLocale()]);
  const [result, growth, queue] = await Promise.all([getAllMembers(), getMemberGrowth(), getPaymentQueue("pending")]);

  if (!result.ok) {
    const t = copy[locale];
    return (
      <div className="mx-auto max-w-7xl">
        <h1 className="text-2xl tracking-tight text-ink-900">{t.title}</h1>
        <p className="mt-4 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{t.failed}</p>
      </div>
    );
  }

  return (
    <MembersDashboard
      locale={locale}
      filters={parseMemberFilters(params)}
      requestedPage={Number(Array.isArray(params.page) ? params.page[0] : params.page)}
      members={result.members}
      growth={growth.ok ? growth.rows : null}
      queue={queue.ok ? queue.payments : null}
    />
  );
}
