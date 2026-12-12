"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Loader2, Lock, Mail, Phone, UserRound } from "lucide-react";
import { toast } from "sonner";

import { saveMemberProfile } from "@/lib/actions/members";
import { createClient } from "@/lib/supabase/client";
import { formatTaka, membershipCopy } from "@/lib/i18n/membership";
import {
  bloodGroups,
  memberPlans,
  normalizeBdPhone,
  sortedDistricts,
  type MemberPlan,
  type MembershipSettings,
} from "@/lib/types/members";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InvolvementFields } from "./InvolvementFields";
import { Select } from "./Select";

type Errors = Partial<Record<"name" | "email" | "phone" | "profession" | "password" | "confirm" | "form", string>>;

export function JoinForm({ locale, settings }: { locale: "bn" | "en"; settings: MembershipSettings }) {
  const t = membershipCopy[locale];
  const router = useRouter();
  const requested = useSearchParams().get("plan");
  const [plan, setPlan] = useState<MemberPlan>(
    (memberPlans as readonly string[]).includes(requested ?? "") ? (requested as MemberPlan) : "general"
  );
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [sentEmail, setSentEmail] = useState(false);

  const planPrice: Record<MemberPlan, string> = {
    free: t.plans.free.price,
    general: `${t.plans.monthly(formatTaka(settings.monthly_fee, locale))} · ${t.plans.admission(formatTaka(settings.admission_fee, locale))}`,
    lifetime: t.plans.lifetime.price,
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("full_name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    const phone = normalizeBdPhone(String(form.get("phone") ?? ""));
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");
    const profession = String(form.get("profession") ?? "");

    const found: Errors = {};
    if (!name) found.name = t.join.errName;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) found.email = t.join.errEmail;
    if (!phone) found.phone = t.join.errPhone;
    if (!profession) found.profession = t.involvement.errProfession;
    if (password.length < 8) found.password = t.join.errPassword;
    else if (password !== confirm) found.confirm = t.join.errMatch;
    setErrors(found);
    if (Object.keys(found).length) return;

    setPending(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Kept on the login too, so the profile form can be prefilled if the
        // member row below isn't written (or email confirmation is turned on).
        data: {
          full_name: name,
          phone,
          district: form.get("district") || null,
          blood_group: form.get("blood_group") || null,
          profession,
          roles: form.getAll("roles").map(String),
        },
        emailRedirectTo: `${window.location.origin}/${locale}/auth/callback?next=/${locale}/account`,
      },
    });

    if (error) {
      setPending(false);
      const exists = /already registered|already exists/i.test(error.message);
      setErrors({ form: exists ? t.join.errExists : `${t.join.errFailed} (${error.message})` });
      return;
    }

    if (!data.session) {
      setPending(false);
      setSentEmail(true);
      return;
    }

    // The password went to Supabase Auth above; it has no business in a Server Action.
    form.delete("password");
    form.delete("confirm");
    form.set("locale", locale);
    form.set("phone", phone!);
    const saved = await saveMemberProfile(form);
    if (!saved.ok) toast.error(saved.error);
    else toast.success(t.join.welcome);

    router.push(`/${locale}/account${plan === "free" ? "" : `?pay=${plan}`}`);
    router.refresh();
  };

  if (sentEmail) {
    return (
      <p role="status" className="rounded-lg border border-success-line bg-success-soft px-4 py-3 text-sm text-success">
        {t.join.checkEmail}
      </p>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      {errors.form && (
        <div role="alert" className="rounded-lg border border-danger-line bg-danger-soft px-4 py-3 text-sm text-danger">
          {errors.form}{" "}
          {errors.form === t.join.errExists && (
            <Link href={`/${locale}/login`} className="font-semibold underline">
              {t.page.login}
            </Link>
          )}
        </div>
      )}

      <fieldset>
        <legend className="text-sm font-medium text-ink-800">{t.join.plan}</legend>
        <div className="mt-2 grid gap-2">
          {memberPlans.map((option) => (
            <label
              key={option}
              className={cn(
                "flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 transition-ui",
                plan === option
                  ? "border-brand-700 bg-brand-50"
                  : "border-ink-200 bg-surface hover:border-brand-300"
              )}
            >
              <input
                type="radio"
                name="plan"
                value={option}
                checked={plan === option}
                onChange={() => setPlan(option)}
                className="size-4 accent-brand-800"
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-ink-900">{t.plans[option].name}</span>
                <span className="block text-xs text-ink-600">{planPrice[option]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field label={t.join.name} icon={UserRound} required error={errors.name}>
        {(props) => <Input {...props} name="full_name" autoComplete="name" maxLength={120} />}
      </Field>

      <Field label={t.join.email} icon={Mail} required error={errors.email}>
        {(props) => (
          <Input {...props} name="email" type="email" inputMode="email" autoComplete="email" placeholder="example@email.com" />
        )}
      </Field>

      <Field label={t.join.phone} icon={Phone} required helper={t.join.phoneHelp} error={errors.phone}>
        {(props) => (
          <Input {...props} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01712345678" />
        )}
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t.join.district}>
          {(props) => (
            <Select {...props} name="district" defaultValue="">
              <option value="">{t.join.choose}</option>
              {sortedDistricts(locale).map((d) => (
                <option key={d.id} value={d.id}>
                  {d[locale]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t.join.bloodGroup}>
          {(props) => (
            <Select {...props} name="blood_group" defaultValue="">
              <option value="">{t.join.choose}</option>
              {bloodGroups.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      <InvolvementFields locale={locale} requireProfession error={errors.profession} />

      <Field
        label={t.join.password}
        icon={Lock}
        required
        helper={t.join.passwordHelp}
        error={errors.password}
        action={
          <button
            type="button"
            onClick={() => setShowPassword((shown) => !shown)}
            className="-my-3 inline-flex min-h-11 items-center gap-1 text-xs font-medium text-brand-700 hover:text-brand-800"
            aria-pressed={showPassword}
          >
            {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            <span className="sr-only">
              {locale === "bn"
                ? showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"
                : showPassword ? "Hide password" : "Show password"}
            </span>
          </button>
        }
      >
        {(props) => (
          <Input {...props} name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" />
        )}
      </Field>

      <Field label={t.join.confirm} icon={Lock} required error={errors.confirm}>
        {(props) => (
          <Input {...props} name="confirm" type={showPassword ? "text" : "password"} autoComplete="new-password" />
        )}
      </Field>

      <p className="text-xs leading-relaxed text-ink-500">{t.join.privacy}</p>

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {pending ? t.join.submitting : t.join.submit}
      </Button>

      <p className="text-center text-sm text-ink-600">
        {t.page.haveAccount}{" "}
        <Link href={`/${locale}/login`} className="font-semibold text-brand-700 hover:underline">
          {t.page.login}
        </Link>
      </p>
    </form>
  );
}
