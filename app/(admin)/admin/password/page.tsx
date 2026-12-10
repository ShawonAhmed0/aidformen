import { StaffPasswordForm } from "@/components/admin/StaffPasswordForm";
import { EDITOR_HOME, MUST_CHANGE_PASSWORD } from "@/lib/auth/staff";
import { getAdminLocale } from "@/lib/i18n/admin-server";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";

const copy = {
  bn: {
    title: "পাসওয়ার্ড বদলান",
    intro: "আপনার অ্যাডমিন প্যানেলের পাসওয়ার্ড।",
    forced:
      "আপনার অ্যাকাউন্ট একটি অস্থায়ী পাসওয়ার্ড দিয়ে তৈরি হয়েছে। চালিয়ে যেতে নিজের একটি পাসওয়ার্ড বেছে নিন।",
  },
  en: {
    title: "Change password",
    intro: "Your password for the admin panel.",
    forced: "Your account was created with a temporary password. Choose your own to continue.",
  },
};

export default async function StaffPasswordPage() {
  const supabase = await createClient();
  const [
    {
      data: { user },
    },
    locale,
  ] = await Promise.all([supabase.auth.getUser(), getAdminLocale()]);
  const t = copy[locale];

  const { data: profile } = user
    ? await supabase.from("profiles").select("role").eq("id", user.id).single()
    : { data: null };
  const forced = user?.user_metadata?.[MUST_CHANGE_PASSWORD] === true;

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-2xl tracking-tight text-ink-900">{t.title}</h1>
        <p className="mt-1.5 text-sm text-ink-500">{t.intro}</p>
      </div>
      {forced && (
        <p role="status" className="rounded-lg border border-warning-line bg-warning-soft px-4 py-3 text-sm text-warning">
          {t.forced}
        </p>
      )}
      <Card padded="lg" elevation="sm">
        <StaffPasswordForm home={profile?.role === "editor" ? EDITOR_HOME : "/admin"} />
      </Card>
    </div>
  );
}
