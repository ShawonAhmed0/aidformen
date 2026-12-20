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
  generalPlanAmount,
  idDocumentLabels,
  idDocumentTypes,
  memberPlans,
  normalizeBdPhone,
  paymentMethodLabels,
  paymentMethods,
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

/** Which error each field clears as soon as it is corrected. */
const errorOf: Record<string, keyof Errors> = {
  full_name: "name",
  email: "email",
  phone: "phone",
  profession: "profession",
  profession_other: "professionOther",
  password: "password",
  confirm: "confirm",
  amount: "amount",
  trx_id: "trx",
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
  const [donation, setDonation] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const pay = membershipCopy[locale].pay;
  const identity = membershipCopy[locale].identity;
  const layout = membershipCopy[locale].joinLayout;
  const number = (n: number) => n.toLocaleString(locale === "bn" ? "bn-BD" : "en-IN");

  // A free account is four fields. Photo, profession and roles are asked of
  // paying members; a free one adds them on upgrading (needsCardDetails).
  const full = plan !== "free";
  // Until an admin adds the Bangla QR (or a pay-to number), a paid plan still
  // pays afterwards from the account page, as before.
  const payNow = full && Boolean(settings.qr_image_url || settings.pay_to_number);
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
    if (full && !profession) found.profession = t.involvement.errProfession;
    else if (profession === "other" && !professionOther) found.professionOther = t.involvement.errOther;
    if (full && !photo) found.photo = identity.errPhoto;
    if (full && doc && !docType) found.docType = identity.errDocType;
    if (password.length < 8) found.password = t.join.errPassword;
    else if (full && password !== confirm) found.confirm = t.join.errMatch;
    if (payNow && plan === "lifetime" && !(Number.isInteger(amount) && amount >= 1)) found.amount = t.join.errAmount;
    if (payNow && !TRX_ID_PATTERN.test(trxId)) found.trx = t.join.errTrx;
    setErrors(found);
    if (Object.keys(found).length) {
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
          profession: profession || null,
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
    // takes the same photo and document), so nothing is lost but a retry.
    try {
      // Files picked before switching to the free plan are left out.
      await completeRegistration(form, full ? photo : null, full ? doc : null, trxId, amount, payLater, finish);
    } catch (problem) {
      // A dropped connection mid-way: the account exists, so never leave the button spinning.
      console.error("[join]", problem);
      toast.error(t.join.uploadFailed);
      finish(payLater);
    }
  };

  const completeRegistration = async (
    form: FormData,
    photo: PickedFile | null,
    doc: PickedFile | null,
    trxId: string,
    amount: number,
    payLater: string,
    finish: (path: string) => void
  ) => {
    const phone = normalizeBdPhone(String(form.get("phone") ?? ""));
    const [photoUpload, docUpload] = await Promise.all([
      photo ? uploadMemberPhoto(photo.file, locale) : null,
      doc ? uploadIdDocument(doc.file, locale) : null,
    ]);
    if ((photoUpload && !photoUpload.ok) || (docUpload && !docUpload.ok)) {
      toast.error(t.join.uploadFailed);
      finish(payLater);
      return;
    }

    // The password went to Supabase Auth above; it has no business in a Server Action.
    form.delete("password");
    form.delete("confirm");
    form.set("locale", locale);
    form.set("phone", phone!);
    if (photoUpload?.ok) form.set("photo_url", photoUpload.url);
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
    // The receipt, and the card as it will look once approved.
    finish(`/${locale}/account${paid.data ? `/receipt/${paid.data.id}` : ""}`);
  };

  if (sentEmail) {
    return (
      <p role="status" className="mx-5 my-10 rounded-lg border border-success-line bg-success-soft px-4 py-3 text-sm text-success">
        {t.join.checkEmail}
      </p>
    );
  }

  const fileLabels = { pickLabel: layout.filePick, changeLabel: layout.fileChange, addedLabel: layout.added };
  const paidAmount = plan === "lifetime" ? Number(donation) || null : due;

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      onChange={(event) => {
        const key = errorOf[(event.target as HTMLElement & { name?: string }).name ?? ""];
        if (key && errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
      }}
      noValidate
      className="space-y-5 px-4 pt-4 pb-6 sm:px-7"
    >
      <fieldset>
        <legend className="text-sm font-medium text-ink-700">{t.join.plan}</legend>
        <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
          {memberPlans.map((option) => (
            <label
              key={option}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 transition-ui sm:items-start",
                plan === option ? "border-brand-700 bg-brand-50" : "border-ink-200 bg-surface hover:border-brand-300"
              )}
            >
              <input
                type="radio"
                name="plan"
                value={option}
                checked={plan === option}
                onChange={() => {
                  setPlan(option);
                  setErrors({});
                }}
                className="size-4 shrink-0 accent-brand-800 sm:mt-1"
              />
              {/* One line on a phone, so all three plans and the first field fit the screen. */}
              <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3 sm:block">
                <span className="block text-sm font-semibold text-ink-900">{t.plans[option].name}</span>
                <span className="block text-xs text-ink-600">{planPrice[option]}</span>
              </span>
            </label>
          ))}
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-700" aria-live="polite">
          {t.plans[plan].points.map((point) => (
            <li key={point} className="inline-flex items-center gap-1.5">
              <Check className="size-3.5 shrink-0 text-success" aria-hidden="true" />
              {point}
            </li>
          ))}
          {plan === "free" && (
            <li className="inline-flex items-center gap-1.5 text-ink-500">
              <Minus className="size-3.5 shrink-0" aria-hidden="true" />
              {t.plans.free.without}
            </li>
          )}
        </ul>
      </fieldset>

      <PadSection id="join-account" title={layout.account}>
        <div className={twoColumns}>
          <Field label={t.join.name} required error={errors.name}>
            {(props) => <Input {...props} name="full_name" autoComplete="name" maxLength={120} />}
          </Field>
          <Field label={t.join.phone} required error={errors.phone}>
            {(props) => (
              <Input {...props} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01712345678" />
            )}
          </Field>
          <Field label={t.join.email} required error={errors.email} className={full ? "md:col-span-2" : undefined}>
            {(props) => (
              <Input {...props} name="email" type="email" inputMode="email" autoComplete="email" placeholder="example@email.com" />
            )}
          </Field>
          <Field
            label={t.join.password}
            required
            helper={t.join.passwordHelp}
            error={errors.password}
            action={
              <button
                type="button"
                onClick={() => setShowPassword((shown) => !shown)}
                className="-my-3 inline-flex min-h-11 min-w-11 items-center justify-end gap-1.5 text-xs font-medium text-brand-700 hover:text-brand-800"
              >
                {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                {showPassword ? layout.hide : layout.show}
                <span className="sr-only">{t.join.password}</span>
              </button>
            }
          >
            {(props) => (
              <Input {...props} name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" />
            )}
          </Field>
          {full && (
            <Field label={t.join.confirm} required error={errors.confirm}>
              {(props) => (
                <Input {...props} name="confirm" type={showPassword ? "text" : "password"} autoComplete="new-password" />
              )}
            </Field>
          )}
        </div>
      </PadSection>

      {full && (
        <PadSection id="join-about" title={layout.about}>
          <div className={twoColumns}>
            <ProfessionField
              locale={locale}
              required
              icons={false}
              error={errors.profession}
              otherError={errors.professionOther}
            />
            <Field label={t.join.district}>
              {(props) => <DistrictPicker locale={locale} control={props} />}
            </Field>
            <div className="md:col-span-2">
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
            </div>
          </div>
        </PadSection>
      )}

      {payNow && (
        <PadSection id="join-payment" title={layout.payment}>
          <div className="flex flex-col items-center gap-4 rounded-lg border border-brand-200 bg-brand-50 p-4 sm:flex-row">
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
              {plan === "general" ? (
                <>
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
                  <p aria-live="polite" className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-medium">{pay.amountDue}</span>
                    <span className="font-display text-3xl leading-tight">{formatTaka(due, locale)}</span>
                    <span className="text-xs">{pay.includesAdmission(formatTaka(settings.admission_fee, locale))}</span>
                  </p>
                </>
              ) : (
                <Field label={pay.donation} helper={pay.donationHelp} required error={errors.amount}>
                  {(props) => (
                    <Input
                      {...props}
                      name="amount"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      value={donation}
                      onChange={(event) => setDonation(event.target.value)}
                    />
                  )}
                </Field>
              )}
              <p>
                {t.join.payHelp} {settings.qr_image_url && pay.scanHelp}
              </p>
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

          <div className={twoColumns}>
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
          </div>
        </PadSection>
      )}

      {full && (
        <PadSection id="join-extra" title={layout.extra}>
          <RoleChips locale={locale} />
          <div className={twoColumns}>
            <div className={cn("space-y-2", !doc && "md:col-span-2")}>
              <UploadRow
                {...fileLabels}
                locale={locale}
                label={layout.proofLabel}
                help={identity.docHelp}
                icon={IdCard}
                accept={IMAGES_OR_PDF}
                picked={doc}
                error={errors.doc}
                onPick={(file) => pickFile(file, "doc")}
              />
              <p className="text-xs text-ink-500">{layout.proofPrivate}</p>
            </div>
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
      )}

      <div className="space-y-3">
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
            : !full
              ? layout.submitFree
              : payNow && paidAmount
                ? layout.submitPaid(formatTaka(paidAmount, locale))
                : layout.submit}
        </Button>

        <p className="text-xs leading-relaxed text-ink-600">
          {!full ? layout.afterFree : payNow ? layout.afterPaid : layout.afterPayLater} {t.join.privacy}
        </p>

        <p className="text-center text-sm text-ink-600">
          {t.page.haveAccount}{" "}
          <Link href={`/${locale}/login`} className="inline-flex min-h-11 items-center font-semibold text-brand-700 hover:underline">
            {t.page.login}
          </Link>
        </p>
      </div>
    </form>
  );
}

// From md: in anything narrower an upload row has no room for its own text.
const twoColumns = "grid gap-x-5 gap-y-4 md:grid-cols-2";

/** A part of the sheet: ruled off from the one above, under a plain heading. */
function PadSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3 border-t border-ink-200 pt-4">
      <h2 id={id} className="font-sans text-base font-semibold text-brand-900">
        {title}
      </h2>
      {children}
    </section>
  );
}
