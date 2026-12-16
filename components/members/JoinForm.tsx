"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  Receipt,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { checkJoinDetails, saveMemberProfile, submitMemberPayment } from "@/lib/actions/members";
import { emailDomainProblem } from "@/lib/members/email-check";
import { createClient } from "@/lib/supabase/client";
import { checkMemberFile, uploadIdDocument, uploadMemberPhoto } from "@/lib/supabase/member-upload";
import { isOwnStorageUrl } from "@/lib/images/own-storage";
import { formatTaka, membershipCopy } from "@/lib/i18n/membership";
import {
  bloodGroups,
  districtLabel,
  generalPlanAmount,
  memberPlans,
  normalizeBdPhone,
  paymentMethodLabels,
  paymentMethods,
  professionLabel,
  TRX_ID_PATTERN,
  type IdDocumentType,
  type MemberPlan,
  type MembershipSettings,
} from "@/lib/types/members";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { IdDocumentPicker, PhotoPicker } from "./IdentityFields";
import { InvolvementFields } from "./InvolvementFields";
import { DistrictPicker } from "./DistrictPicker";
import { Select } from "./Select";

type Errors = Partial<
  Record<
    | "name"
    | "email"
    | "phone"
    | "profession"
    | "professionOther"
    | "photo"
    | "docType"
    | "doc"
    | "password"
    | "confirm"
    | "amount"
    | "trx"
    | "form",
    string
  >
>;

type Picked = { file: File; name: string; preview: string | null };

/** The few typed values the preview shows, read from the uncontrolled fields. */
type Draft = { name: string; profession: string; professionOther: string; method: string; trx: string; amount: string };

const readDraft = (form: HTMLFormElement): Draft => {
  const data = new FormData(form);
  const text = (key: string) => String(data.get(key) ?? "").trim();
  return {
    name: text("full_name"),
    profession: text("profession"),
    professionOther: text("profession_other"),
    method: text("method") || "bkash",
    trx: text("trx_id").replace(/\s+/g, "").toUpperCase(),
    amount: text("amount"),
  };
};

const pickedFrom = (file: File): Picked => ({
  file,
  name: file.name,
  preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
});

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
  const [photo, setPhoto] = useState<Picked | null>(null);
  const [docType, setDocType] = useState<IdDocumentType | "">("");
  const [doc, setDoc] = useState<Picked | null>(null);
  const [months, setMonths] = useState(12);
  const [attempt, setAttempt] = useState(0);
  const [draft, setDraft] = useState<Draft>({
    name: "",
    profession: "",
    professionOther: "",
    method: "bkash",
    trx: "",
    amount: "",
  });
  const [district, setDistrict] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const pay = membershipCopy[locale].pay;
  const identity = membershipCopy[locale].identity;
  const layout = membershipCopy[locale].joinLayout;
  const number = (n: number) => n.toLocaleString(locale === "bn" ? "bn-BD" : "en-IN");

  // Until an admin adds the Bangla QR (or a pay-to number), a paid plan still
  // pays afterwards from the account page, as before.
  const payNow = plan !== "free" && Boolean(settings.qr_image_url || settings.pay_to_number);
  const due = generalPlanAmount(settings, months, true);
  const instructions = locale === "en" ? settings.instructions_en || settings.instructions : settings.instructions;

  // The form is long: after a refused submit, bring the first problem into view.
  useEffect(() => {
    if (attempt) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [attempt]);

  const pickFile = (file: File, allowPdf: boolean, key: "photo" | "doc") => {
    const problem = checkMemberFile(file, allowPdf, locale);
    if (problem) {
      setErrors((current) => ({ ...current, [key]: problem }));
      return;
    }
    setErrors((current) => ({ ...current, [key]: undefined }));
    (key === "photo" ? setPhoto : setDoc)((previous) => {
      if (previous?.preview) URL.revokeObjectURL(previous.preview);
      return pickedFrom(file);
    });
  };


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
    const professionOther = String(form.get("profession_other") ?? "").trim();
    const trxId = String(form.get("trx_id") ?? "").replace(/\s+/g, "");
    const amount = Number(form.get("amount") ?? 0);

    const found: Errors = {};
    if (!name) found.name = t.join.errName;
    const domainProblem = emailDomainProblem(email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) found.email = t.join.errEmail;
    else if (domainProblem?.kind === "typo") found.email = t.join.errEmailTypo(domainProblem.suggestion);
    else if (domainProblem?.kind === "disposable") found.email = t.join.errEmailDisposable;
    if (!phone) found.phone = t.join.errPhone;
    if (!profession) found.profession = t.involvement.errProfession;
    else if (profession === "other" && !professionOther) found.professionOther = t.involvement.errOther;
    if (!photo) found.photo = identity.errPhoto;
    if (doc && !docType) found.docType = identity.errDocType;
    if (password.length < 8) found.password = t.join.errPassword;
    else if (password !== confirm) found.confirm = t.join.errMatch;
    if (payNow && plan === "lifetime" && !(Number.isInteger(amount) && amount >= 1)) found.amount = t.join.errAmount;
    if (payNow && !TRX_ID_PATTERN.test(trxId)) found.trx = t.join.errTrx;
    setErrors(found);
    if (Object.keys(found).length || !photo) {
      setAttempt((n) => n + 1);
      return;
    }

    setPending(true);

    // Before the login exists: a mistyped domain or a number already in use
    // must not leave behind an account with no profile. If the check itself
    // can't be reached, carry on; the database still refuses a duplicate number.
    try {
      const probe = new FormData();
      probe.set("locale", locale);
      probe.set("email", email);
      probe.set("phone", phone ?? "");
      const checked = await checkJoinDetails(probe);
      if (checked.ok && (checked.data?.email || checked.data?.phone)) {
        setPending(false);
        setErrors({ email: checked.data.email ?? undefined, phone: checked.data.phone ?? undefined });
        setAttempt((n) => n + 1);
        return;
      }
    } catch (problem) {
      console.warn("[join] pre-check unavailable:", problem);
    }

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
          profession_other: profession === "other" ? professionOther : null,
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

    const payLater = `/${locale}/account${plan === "free" ? "" : `?pay=${plan}`}`;
    const finish = (path: string) => {
      router.push(path);
      router.refresh();
    };

    // Only now is there a signed-in folder to upload into. If anything below
    // fails, the account page asks for what is missing (its profile form
    // requires the same photo and document), so nothing is lost but a retry.
    try {
      await completeRegistration(form, photo, doc, trxId, amount, payLater, finish);
    } catch (problem) {
      // A dropped connection mid-way: the account exists, so never leave the button spinning.
      console.error("[join]", problem);
      toast.error(t.join.uploadFailed);
      finish(payLater);
    }
  };

  const completeRegistration = async (
    form: FormData,
    photo: Picked,
    doc: Picked | null,
    trxId: string,
    amount: number,
    payLater: string,
    finish: (path: string) => void
  ) => {
    const phone = normalizeBdPhone(String(form.get("phone") ?? ""));
    const [photoUpload, docUpload] = await Promise.all([
      uploadMemberPhoto(photo.file, locale),
      doc ? uploadIdDocument(doc.file, locale) : null,
    ]);
    if (!photoUpload.ok || (docUpload && !docUpload.ok)) {
      toast.error(t.join.uploadFailed);
      finish(payLater);
      return;
    }

    // The password went to Supabase Auth above; it has no business in a Server Action.
    form.delete("password");
    form.delete("confirm");
    form.set("locale", locale);
    form.set("phone", phone!);
    form.set("photo_url", photoUpload.url);
    if (docUpload?.ok) {
      form.set("id_document_type", docType);
      form.set("id_document_path", docUpload.path);
    } else {
      form.delete("id_document_type");
    }
    const saved = await saveMemberProfile(form);
    if (!saved.ok) {
      toast.error(saved.error);
      finish(payLater);
      return;
    }

    if (!payNow) {
      toast.success(t.join.welcome);
      finish(payLater);
      return;
    }

    const payment = new FormData();
    payment.set("locale", locale);
    payment.set("context", "join");
    payment.set("plan", plan);
    payment.set("months", String(months));
    payment.set("amount", String(plan === "lifetime" ? amount : 0));
    payment.set("method", String(form.get("method") ?? "other"));
    payment.set("paid_from", String(form.get("paid_from") ?? ""));
    payment.set("trx_id", trxId);
    const paid = await submitMemberPayment(payment);
    if (!paid.ok) {
      // The account exists; the payment form there takes the TrxID again.
      toast.error(paid.error);
      finish(payLater);
      return;
    }
    toast.success(t.join.paySubmitted);
    finish(`/${locale}/account`);
  };

  if (sentEmail) {
    return (
      <p role="status" className="rounded-lg border border-success-line bg-success-soft px-4 py-3 text-sm text-success">
        {t.join.checkEmail}
      </p>
    );
  }

  let step = 0;
  const nextStep = () => number(++step);

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      // The fields stay uncontrolled; the preview only reads them as they change.
      onChange={(event) => setDraft(readDraft(event.currentTarget))}
      noValidate
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_22rem]"
    >
      <div className="space-y-6 lg:col-start-1">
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

        <FormSection id="join-plan" step={nextStep()} title={t.join.plan}>
          <fieldset>
            <legend className="sr-only">{t.join.plan}</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {memberPlans.map((option) => (
                <label
                  key={option}
                  className={cn(
                    "flex min-h-14 cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 transition-ui",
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
                    className="mt-1 size-4 shrink-0 accent-brand-800"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink-900">{t.plans[option].name}</span>
                    <span className="block text-xs text-ink-600">{planPrice[option]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </FormSection>

        <FormSection id="join-basic" step={nextStep()} title={layout.basic}>
          <Field label={t.join.name} icon={UserRound} required error={errors.name}>
            {(props) => <Input {...props} name="full_name" autoComplete="name" maxLength={120} />}
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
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
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t.join.district}>
              {(props) => <DistrictPicker locale={locale} control={props} onChange={setDistrict} />}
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

          <InvolvementFields
            locale={locale}
            requireProfession
            error={errors.profession}
            otherError={errors.professionOther}
          />
        </FormSection>

        <FormSection id="join-identity" step={nextStep()} title={identity.title} hint={identity.hint}>
          <PhotoPicker
            locale={locale}
            preview={photo?.preview ?? null}
            error={errors.photo}
            onPick={(file) => pickFile(file, false, "photo")}
          />
          <IdDocumentPicker
            locale={locale}
            type={docType}
            onType={(value) => {
              setDocType(value);
              if (value) setErrors((current) => ({ ...current, docType: undefined }));
            }}
            picked={doc}
            errors={{ type: errors.docType, doc: errors.doc }}
            onPick={(file) => pickFile(file, true, "doc")}
          />
        </FormSection>

        {payNow && (
          <FormSection id="join-pay" step={nextStep()} title={t.join.payTitle} hint={t.join.payHelp}>
            {plan === "general" ? (
              <div className="grid items-end gap-5 sm:grid-cols-2">
                <Field label={pay.months}>
                  {(props) => (
                    <Select {...props} value={months} onChange={(event) => setMonths(Number(event.target.value))}>
                      <option value={12}>
                        {pay.yearOption} — {formatTaka(settings.yearly_fee, locale)}
                      </option>
                      {Array.from({ length: 11 }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {pay.monthOption(number(n))} — {formatTaka(settings.monthly_fee * n, locale)}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <div className="rounded-lg bg-brand-50 px-4 py-2.5" aria-live="polite">
                  <span className="block text-xs font-medium text-brand-800">{pay.amountDue}</span>
                  <span className="block font-display text-2xl text-brand-900">{formatTaka(due, locale)}</span>
                  <span className="block text-xs text-brand-800">
                    {pay.includesAdmission(formatTaka(settings.admission_fee, locale))}
                  </span>
                </div>
              </div>
            ) : (
              <Field label={pay.donation} helper={pay.donationHelp} required error={errors.amount}>
                {(props) => <Input {...props} name="amount" type="number" inputMode="numeric" min={1} step={1} />}
              </Field>
            )}

            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              {settings.qr_image_url && (
                <a
                  href={settings.qr_image_url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={t.join.qrOpen}
                  className="relative block size-56 shrink-0 overflow-hidden rounded-lg border border-ink-200 bg-white"
                >
                  <Image
                    src={settings.qr_image_url}
                    alt="Bangla QR"
                    fill
                    sizes="224px"
                    unoptimized={!isOwnStorageUrl(settings.qr_image_url)}
                    className="object-contain p-2"
                  />
                </a>
              )}
              <div className="w-full space-y-2 text-sm text-ink-700">
                <p>{pay.scanHelp}</p>
                {(settings.pay_to_name || settings.pay_to_number) && (
                  <p>
                    <span className="font-medium text-ink-900">{pay.payTo}:</span> {settings.pay_to_name}
                    {settings.pay_to_name && settings.pay_to_number ? " · " : ""}
                    <span className="font-semibold tabular-nums">{settings.pay_to_number}</span>
                  </p>
                )}
                {instructions && <p className="whitespace-pre-line text-ink-600">{instructions}</p>}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={pay.method} required>
                {(props) => (
                  <Select {...props} name="method" defaultValue="bkash">
                    {paymentMethods.map((method) => (
                      <option key={method} value={method}>
                        {paymentMethodLabels[method][locale]}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label={pay.paidFrom}>
                {(props) => <Input {...props} name="paid_from" inputMode="tel" maxLength={40} />}
              </Field>
              <Field label={pay.trxId} helper={pay.trxHelp} required error={errors.trx} className="sm:col-span-2">
                {(props) => (
                  <Input
                    {...props}
                    name="trx_id"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={40}
                    className={cn(props.className, "font-mono uppercase tracking-wide")}
                  />
                )}
              </Field>
            </div>
          </FormSection>
        )}

        <FormSection id="join-account" step={nextStep()} title={layout.account} hint={layout.accountHint}>
          <div className="grid gap-5 sm:grid-cols-2">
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
          </div>
        </FormSection>
      </div>

      <JoinPreview
        locale={locale}
        plan={plan}
        payNow={payNow}
        name={draft.name}
        profession={professionLabel(draft.profession || null, locale, draft.professionOther)}
        district={districtLabel(district, locale)}
        photo={photo?.preview ?? null}
        hasDoc={Boolean(doc)}
        trx={draft.trx}
        method={draft.method}
        amount={plan === "lifetime" ? Number(draft.amount) || null : due}
      />

      <div className="space-y-4 rounded-xl border border-ink-200 bg-surface p-4 shadow-xs sm:p-5 lg:col-start-1">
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
      </div>
    </form>
  );
}

/** A numbered part of the form, under a dark title bar. */
function FormSection({
  id,
  step,
  title,
  hint,
  children,
}: {
  id: string;
  step: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="overflow-hidden rounded-xl border border-ink-200 bg-surface shadow-xs">
      <div className="flex items-start gap-3 bg-brand-900 px-4 py-3 sm:px-5">
        <span
          aria-hidden="true"
          className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-semibold tabular-nums text-white"
        >
          {step}
        </span>
        <div className="min-w-0">
          <h2 id={id} className="font-sans text-base leading-snug font-semibold text-white">
            {title}
          </h2>
          {hint && <p className="mt-0.5 text-sm text-brand-100">{hint}</p>}
        </div>
      </div>
      <div className="space-y-5 p-4 sm:p-5">{children}</div>
    </section>
  );
}

/**
 * What the registration will look like, read from the form as it is filled
 * in. Only things that are true before an administrator has looked at it:
 * no member ID, no "verified" — those come with the approval.
 */
function JoinPreview({
  locale,
  plan,
  payNow,
  name,
  profession,
  district,
  photo,
  hasDoc,
  trx,
  method,
  amount,
}: {
  locale: "bn" | "en";
  plan: MemberPlan;
  payNow: boolean;
  name: string;
  profession: string | null;
  district: string | null;
  photo: string | null;
  hasDoc: boolean;
  trx: string;
  method: string;
  amount: number | null;
}) {
  const t = membershipCopy[locale];
  const layout = t.joinLayout;
  const paid = plan !== "free";
  const status = !paid ? layout.statusFree : payNow ? layout.statusPending : layout.statusPayLater;
  const methodLabel = (paymentMethods as readonly string[]).includes(method)
    ? paymentMethodLabels[method as (typeof paymentMethods)[number]][locale]
    : null;

  const checklist = [
    { label: layout.photo, done: Boolean(photo) },
    { label: layout.proof, done: hasDoc },
    ...(payNow && paid ? [{ label: layout.trx, done: TRX_ID_PATTERN.test(trx) }] : []),
  ];

  return (
    <aside
      aria-labelledby="join-preview"
      // Scrolls inside itself on a short laptop screen, where the sticky panel
      // would otherwise hide its own bottom until the end of the form.
      className="overflow-hidden rounded-xl border border-ink-200 bg-surface shadow-xs lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto"
    >
      <div className="border-b border-ink-200 bg-surface-sunken px-4 py-3">
        <h2 id="join-preview" className="font-sans text-base font-semibold text-ink-900">
          {layout.previewTitle}
        </h2>
        <p className="text-xs text-ink-500">{layout.previewHint}</p>
      </div>

      <div className="space-y-4 p-4">
        {/* A sentence, not a label: it wraps in the narrow column at 1024. */}
        <Badge
          tone={!paid ? "success" : payNow ? "warning" : "neutral"}
          className="max-w-full items-start rounded-2xl whitespace-normal [&_svg]:mt-[0.2em]"
        >
          {paid ? <Clock className="size-3.5" aria-hidden="true" /> : <CheckCircle2 className="size-3.5" aria-hidden="true" />}
          {status}
        </Badge>

        <div className="flex items-center gap-3">
          <span className="relative size-16 shrink-0 overflow-hidden rounded-full bg-surface-sunken ring-2 ring-brand-100">
            {photo ? (
              // A local object URL of the picked file: next/image can't load it.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="" className="size-full object-cover" />
            ) : (
              <UserRound className="absolute inset-0 m-auto size-7 text-ink-300" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <p className={cn("truncate font-semibold", name ? "text-ink-900" : "text-ink-400")}>
              {name || layout.previewName}
            </p>
            {(profession || district) && (
              <p className="truncate text-sm text-ink-600">{[profession, district].filter(Boolean).join(" · ")}</p>
            )}
          </div>
        </div>

        <dl className="divide-y divide-ink-100 border-y border-ink-100 text-sm">
          <div className="flex justify-between gap-3 py-2">
            <dt className="text-ink-500">{t.account.plan}</dt>
            <dd className="text-end font-medium text-ink-900">{t.plans[plan].name}</dd>
          </div>
          <div className="flex justify-between gap-3 py-2">
            <dt className="text-ink-500">{t.account.memberId}</dt>
            <dd className="text-end text-ink-700">{paid ? t.account.noMemberId : layout.memberIdFree}</dd>
          </div>
        </dl>

        <div>
          <p className="text-xs font-medium text-ink-500">{layout.checklist}</p>
          <ul className="mt-1.5 space-y-1.5 text-sm">
            {checklist.map((item) => (
              <li key={item.label} className="flex items-center gap-2">
                {item.done ? (
                  <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden="true" />
                ) : (
                  <Circle className="size-4 shrink-0 text-ink-300" aria-hidden="true" />
                )}
                <span className={item.done ? "text-ink-900" : "text-ink-500"}>{item.label}</span>
                <span className="sr-only">— {item.done ? layout.done : layout.missing}</span>
              </li>
            ))}
          </ul>
        </div>

        {payNow && paid && (
          <div className="rounded-lg border border-brand-100 bg-brand-50 p-3">
            <p className="flex items-center gap-1.5 text-xs font-medium text-brand-800">
              <Receipt className="size-3.5" aria-hidden="true" />
              {layout.summary}
            </p>
            <p className="mt-1 font-display text-2xl text-brand-900">
              {amount ? formatTaka(amount, locale) : "—"}
            </p>
            <dl className="mt-1 space-y-0.5 text-xs text-brand-900">
              {methodLabel && (
                <div className="flex justify-between gap-3">
                  <dt className="text-brand-800">{t.pay.method}</dt>
                  <dd className="text-end">{methodLabel}</dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-brand-800">TrxID</dt>
                <dd className="truncate text-end font-mono uppercase">{trx || "—"}</dd>
              </div>
            </dl>
          </div>
        )}

        <div>
          <p className="text-xs font-medium text-ink-500">{layout.includes}</p>
          <ul className="mt-1.5 space-y-1.5 text-sm text-ink-700">
            {t.plans[plan].points.map((point) => (
              <li key={point} className="flex items-start gap-2">
                <Check className="mt-1 size-3.5 shrink-0 text-brand-700" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
}
