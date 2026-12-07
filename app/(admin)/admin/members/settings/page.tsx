import { MembershipSettingsEditor } from "@/components/admin/MembershipSettingsEditor";
import { getMembershipSettingsFresh } from "@/lib/content/members";
import { getAdminLocale } from "@/lib/i18n/admin-server";

const copy = {
  bn: {
    title: "ফি ও QR",
    intro: "সদস্যপদের ফি, বাংলা QR কোড এবং পেমেন্টের নির্দেশনা। সদস্যপদ পাতা ও সদস্যদের পেমেন্ট ফর্মে দেখায়।",
  },
  en: {
    title: "Fees & QR",
    intro: "Membership fees, the Bangla QR code and payment instructions. Shown on the membership page and in members' payment form.",
  },
};

export default async function MembershipSettingsPage() {
  const [settings, locale] = await Promise.all([getMembershipSettingsFresh(), getAdminLocale()]);
  const t = copy[locale];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl tracking-tight text-ink-900">{t.title}</h1>
        <p className="mt-1.5 text-sm text-ink-500">{t.intro}</p>
      </div>
      <MembershipSettingsEditor settings={settings} />
    </div>
  );
}
