import { redirect } from "next/navigation";

import { StaffAccessManager, type StaffAccount } from "@/components/admin/StaffAccessManager";
import { requireAdminManager } from "@/lib/actions/shared";
import { getAdminLocale } from "@/lib/i18n/admin-server";

const copy = {
  bn: {
    eyebrow: "অ্যাকাউন্টের নিরাপত্তা",
    heading: "স্টাফ ও অ্যাক্সেস",
    intro:
      "অ্যাডমিন ও এডিটরের অ্যাকাউন্ট তৈরি করুন, ভূমিকা বদলান বা অ্যাক্সেস সরান। এই পাতা শুধু সুপার অ্যাডমিন দেখতে পান।",
    loadFailed: "স্টাফের তালিকা পড়া যায়নি।",
  },
  en: {
    eyebrow: "Account security",
    heading: "Staff & access",
    intro:
      "Create admin and editor accounts, change their role or remove their access. Only a superadmin sees this page.",
    loadFailed: "The staff list could not be read.",
  },
};

export default async function AdminAccessPage() {
  const auth = await requireAdminManager();
  if (!auth.ok) redirect("/admin");

  const [{ data, error }, locale] = await Promise.all([
    auth.supabase.rpc("list_staff_accounts"),
    getAdminLocale(),
  ]);
  const t = copy[locale];
  if (error) console.error("[staff-access] list failed", error.code);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-700">{t.eyebrow}</p>
        <h1 className="mt-1 text-2xl tracking-tight text-ink-900">{t.heading}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-600">{t.intro}</p>
      </div>

      {error && (
        <p className="rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{t.loadFailed}</p>
      )}

      <StaffAccessManager currentUserId={auth.userId} staff={(data as StaffAccount[] | null) ?? []} />
    </div>
  );
}
