"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Camera, Check, Eye, EyeOff, IdCard, Loader2, Minus, Receipt } from "lucide-react";
import { toast } from "sonner";

import { checkJoinDetails, saveMemberProfile, submitMemberPayment } from "@/lib/actions/members";
import { emailDomainProblem } from "@/lib/members/email-check";
import { createClient } from "@/lib/supabase/client";
import { checkMemberFile, uploadIdDocument, uploadMemberPhoto, uploadPaymentProof } from "@/lib/supabase/member-upload";
import { isOwnStorageUrl } from "@/lib/images/own-storage";
import { formatTaka, membershipCopy } from "@/lib/i18n/membership";
import {
  bloodGroups,
  districtLabel,
  generalPlanAmount,
  idDocumentLabels,
  idDocumentTypes,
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
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DistrictPicker } from "./DistrictPicker";
import { ProfessionField, RoleChips } from "./InvolvementFields";
import { JoinPreview } from "./JoinPreview";
import { Select } from "./Select";
import { UploadRow, type PickedFile } from "./UploadRow";

const IMAGES = "image/jpeg,image/png,image/webp";
const IMAGES_OR_PDF = `${IMAGES},application/pdf`;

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
    | "receipt"
    | "password"
    | "confirm"
    | "amount"
    | "trx"
    | "form",
    string
  >
>;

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

const pickedFrom = (file: File): PickedFile => ({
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
  const [photo, setPhoto] = useState<PickedFile | null>(null);
  const [docType, setDocType] = useState<IdDocumentType | "">("");
  const [doc, setDoc] = useState<PickedFile | null>(null);
  const [receipt, setReceipt] = useState<PickedFile | null>(null);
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

  const pickFile = (file: File, key: "photo" | "doc" | "receipt") => {
    const problem = checkMemberFile(file, key !== "photo", locale);
    if (problem) {
      setErrors((current) => ({ ...current, [key]: problem }));
      return;
    }
    setErrors((current) => ({ ...current, [key]: undefined }));
    ({ photo: setPhoto, doc: setDoc, receipt: setReceipt })[key]((previous) => {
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
    photo: PickedFile,
    doc: PickedFile | null,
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

    // Optional, and the TrxID is what gets checked: a receipt that won't
    // upload must not hold up the payment.
    const proof = receipt ? await uploadPaymentProof(receipt.file, locale) : null;
    if (proof && !proof.ok) toast.error(layout.receiptFailed);

    const payment = new FormData();
    if (proof?.ok) payment.set("screenshot_path", proof.path);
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
      <p role="status" className="mx-5 my-10 rounded-lg border border-success-line bg-success-soft px-4 py-3 text-sm text-success">
        {t.join.checkEmail}
      </p>
    );
  }

  const fileLabels = { pickLabel: layout.filePick, changeLabel: layout.fileChange, addedLabel: layout.added };
  const paidAmount = plan === "lifetime" ? Number(draft.amount) || null : due;
  const term = plan !== "general" || !payNow ? null : months === 12 ? pay.yearOption : pay.monthOption(number(months));

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      // The fields stay uncontrolled; the preview only reads them as they change.
      onChange={(event) => setDraft(readDraft(event.currentTarget))}
      noValidate
      className="grid gap-y-8 px-5 pt-8 pb-8 sm:px-8 lg:px-10 lg:pb-10 xl:grid-cols-[minmax(0,1fr)_24rem]"
    >
      <div className="space-y-8 xl:col-start-1 xl:pr-8">
        <fieldset>
          <legend className="text-sm font-medium text-ink-700">{t.join.plan}</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {memberPlans.map((option) => (
              <label
                key={option}
                className={cn(
                  "flex min-h-14 cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 transition-ui",
                  plan === option ? "border-brand-700 bg-brand-50" : "border-ink-200 bg-surface hover:border-brand-300"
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

        <PadSection id="join-basic" title={layout.basic}>
          <div className={twoColumns}>
            <Field label={t.join.name} required error={errors.name}>
              {(props) => <Input {...props} name="full_name" autoComplete="name" maxLength={120} />}
            </Field>
            <ProfessionField
              locale={locale}
              required
              icons={false}
              error={errors.profession}
              otherError={errors.professionOther}
            />
            <Field label={t.join.district}>
              {(props) => <DistrictPicker locale={locale} control={props} onChange={setDistrict} />}
            </Field>
            <Field label={t.join.phone} required helper={t.join.phoneHelp} error={errors.phone}>
              {(props) => (
                <Input {...props} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01712345678" />
              )}
            </Field>
            <Field label={t.join.email} required error={errors.email}>
              {(props) => (
                <Input {...props} name="email" type="email" inputMode="email" autoComplete="email" placeholder="example@email.com" />
              )}
            </Field>
            <UploadRow
              {...fileLabels}
              locale={locale}
              label={identity.photo}
              required
              round
              help={identity.photoHelp}
              icon={Camera}
              accept={IMAGES}
              picked={photo}
              error={errors.photo}
              onPick={(file) => pickFile(file, "photo")}
            />
            <Field
              label={t.join.password}
              required
              helper={t.join.passwordHelp}
              error={errors.password}
              action={
                <button
                  type="button"
                  onClick={() => setShowPassword((shown) => !shown)}
                  className="-my-3 inline-flex min-h-11 min-w-11 items-center justify-end text-brand-700 hover:text-brand-800"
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
            <Field label={t.join.confirm} required error={errors.confirm}>
              {(props) => (
                <Input {...props} name="confirm" type={showPassword ? "text" : "password"} autoComplete="new-password" />
              )}
            </Field>
          </div>
          <p className="text-xs text-ink-500">{layout.accountHint}</p>
        </PadSection>

        <PadSection id="join-verify" title={payNow ? layout.verifyPay : layout.verify}>
          <div className={twoColumns}>
            <div className={cn("space-y-5", !payNow && "md:col-span-2")}>
              <UploadRow
                {...fileLabels}
                locale={locale}
                label={layout.proofLabel}
                optional={identity.optional}
                help={identity.docHelp}
                icon={IdCard}
                accept={IMAGES_OR_PDF}
                picked={doc}
                error={errors.doc}
                onPick={(file) => pickFile(file, "doc")}
              />
              <p className="-mt-3 text-xs text-ink-500">{layout.proofPrivate}</p>
              {/* Asked once there is a document to name. */}
              {doc && (
                <Field label={identity.docType} required error={errors.docType}>
                  {(props) => (
                    <Select
                      {...props}
                      name="id_document_type"
                      value={docType}
                      onChange={(event) => {
                        setDocType(event.target.value as IdDocumentType | "");
                        if (event.target.value) setErrors((current) => ({ ...current, docType: undefined }));
                      }}
                    >
                      <option value="">{identity.choose}</option>
                      {idDocumentTypes.map((option) => (
                        <option key={option} value={option}>
                          {idDocumentLabels[option][locale]}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
              )}
            </div>

            {payNow &&
              (plan === "general" ? (
                <Field label={pay.months} required>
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
              ) : (
                <Field label={pay.donation} helper={pay.donationHelp} required error={errors.amount}>
                  {(props) => <Input {...props} name="amount" type="number" inputMode="numeric" min={1} step={1} />}
                </Field>
              ))}

            {payNow && (
              <div className="flex flex-col items-center gap-5 rounded-lg border border-brand-200 bg-brand-50 p-4 sm:flex-row md:col-span-2">
                {settings.qr_image_url && (
                  // Large on purpose: the picture is the bank's whole poster,
                  // and a phone has to read the small code in the middle of it.
                  <a
                    href={settings.qr_image_url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={t.join.qrOpen}
                    className="relative block size-64 shrink-0 overflow-hidden rounded-md border border-brand-200 bg-white"
                  >
                    <Image
                      src={settings.qr_image_url}
                      alt="Bangla QR"
                      fill
                      sizes="256px"
                      unoptimized={!isOwnStorageUrl(settings.qr_image_url)}
                      className="object-contain p-1"
                    />
                  </a>
                )}
                <div className="w-full min-w-0 flex-1 space-y-3 text-sm text-brand-900">
                  {plan === "general" && (
                    <div aria-live="polite">
                      <p className="font-medium">{pay.amountDue}</p>
                      <p className="font-display text-4xl leading-tight">{formatTaka(due, locale)}</p>
                      <p>{pay.includesAdmission(formatTaka(settings.admission_fee, locale))}</p>
                    </div>
                  )}
                  <p>{t.join.payHelp}</p>
                  {settings.qr_image_url && <p>{pay.scanHelp}</p>}
                  {(settings.pay_to_name || settings.pay_to_number) && (
                    <p>
                      {pay.payTo}: {settings.pay_to_name}
                      {settings.pay_to_name && settings.pay_to_number ? " · " : ""}
                      <span className="font-semibold tabular-nums">{settings.pay_to_number}</span>
                    </p>
                  )}
                  {instructions && <p className="whitespace-pre-line">{instructions}</p>}
                </div>
              </div>
            )}

            {payNow && (
              <>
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
                <Field label={pay.trxId} helper={pay.trxHelp} required error={errors.trx}>
                  {(props) => (
                    <Input
                      {...props}
                      name="trx_id"
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      maxLength={40}
                      className={cn(props.className, "font-mono tracking-wide uppercase")}
                    />
                  )}
                </Field>
                <UploadRow
                  {...fileLabels}
                  locale={locale}
                  label={layout.receipt}
                  optional={identity.optional}
                  help={layout.receiptHelp}
                  icon={Receipt}
                  accept={IMAGES_OR_PDF}
                  picked={receipt}
                  error={errors.receipt}
                  onPick={(file) => pickFile(file, "receipt")}
                />
                <Field label={pay.paidFrom}>
                  {(props) => <Input {...props} name="paid_from" inputMode="tel" maxLength={40} />}
                </Field>
              </>
            )}
          </div>
        </PadSection>

        <PadSection id="join-extra" title={layout.extra}>
          <RoleChips locale={locale} />
          <div className={twoColumns}>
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
            <Field label={layout.remarks}>
              {(props) => (
                <Textarea
                  {...props}
                  name="remarks"
                  maxLength={500}
                  placeholder={layout.remarksPlaceholder}
                  className={cn(props.className, "min-h-20")}
                />
              )}
            </Field>
          </div>
        </PadSection>
      </div>

      {/* The slip: torn off along the dashed edge, beside the form or under it. */}
      <div className="border-t-2 border-dashed border-ink-300 pt-8 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:border-t-0 xl:border-l-2 xl:pt-0 xl:pl-8">
        <JoinPreview
          locale={locale}
          plan={plan}
          planDetail={term}
          payNow={payNow}
          name={draft.name}
          profession={professionLabel(draft.profession || null, locale, draft.professionOther)}
          district={districtLabel(district, locale)}
          photo={photo?.preview ?? null}
          hasDoc={Boolean(doc)}
          receipt={receipt}
          trx={draft.trx}
          method={draft.method}
          amount={paidAmount}
        />
      </div>

      <div className="space-y-4 xl:col-start-1 xl:pr-8">
        <div className="rounded-lg border border-brand-200 bg-brand-50 p-4">
          <h2 className="font-sans text-base font-semibold text-brand-900">{layout.includes}</h2>
          <ul className="mt-2 grid gap-x-6 gap-y-1.5 text-sm text-brand-900 sm:grid-cols-2">
            {t.plans[plan].points.map((point) => (
              <li key={point} className="flex items-start gap-2">
                <Check className="mt-1 size-4 shrink-0 text-brand-700" aria-hidden="true" />
                {point}
              </li>
            ))}
            {plan === "free" && (
              <li className="flex items-start gap-2 text-ink-600">
                <Minus className="mt-1 size-4 shrink-0" aria-hidden="true" />
                {t.plans.free.without}
              </li>
            )}
          </ul>
        </div>

        {/* Beside the button that was just pressed, not at the top of a long form. */}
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

        <Button type="submit" size="lg" className="h-auto min-h-13 w-full py-2 whitespace-normal" disabled={pending}>
          {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {pending
            ? t.join.submitting
            : payNow && paidAmount
              ? layout.submitPaid(formatTaka(paidAmount, locale))
              : layout.submit}
        </Button>

        <div className="space-y-1.5 text-xs leading-relaxed text-ink-600">
          {(payNow || plan === "free") && (
            <p className="flex items-start gap-1.5">
              <Check className="mt-0.5 size-3.5 shrink-0 text-brand-700" aria-hidden="true" />
              {payNow ? layout.afterPaid : layout.afterFree}
            </p>
          )}
          <p>{t.join.privacy}</p>
        </div>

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

// From md: in anything narrower an upload row has no room for its own text.
const twoColumns = "grid gap-x-6 gap-y-5 md:grid-cols-2";

/** A part of the sheet: ruled off from the one above, under a plain heading. */
function PadSection({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="space-y-5 border-t border-ink-200 pt-7">
      <h2 id={id} className="font-sans text-lg font-semibold text-brand-900">
        {title}
      </h2>
      {children}
    </section>
  );
}
