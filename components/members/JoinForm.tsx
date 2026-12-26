"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Camera, Check, Eye, EyeOff, IdCard, Loader2, Receipt } from "lucide-react";
import { toast } from "sonner";

import { checkJoinDetails, saveMemberProfile, submitMemberPayment } from "@/lib/actions/members";
import { emailDomainProblem } from "@/lib/members/email-check";
import { createMemberClient } from "@/lib/supabase/client";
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
import { ChosenPlan } from "./ChosenPlan";
import { DistrictPicker } from "./DistrictPicker";
import { ProfessionField, RoleChips } from "./InvolvementFields";
import { Select } from "./Select";
import { UploadRow, type PickedFile } from "./UploadRow";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const IMAGES = "image/jpeg,image/png,image/webp";
const IMAGES_OR_PDF = `${IMAGES},application/pdf`;

type Errors = Partial<
  Record<
    | "name"
    | "email"
    | "phone"
    | "profession"
    | "professionOther"
    | "blood"
    | "photo"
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
  blood_group: "blood",
  password: "password",
  confirm: "confirm",
  amount: "amount",
  trx_id: "trx",
};

/** Which parts of the sheet are filled in, from what is typed so far. Files are counted apart. */
function readProgress(form: HTMLFormElement) {
  const data = new FormData(form);
  const text = (name: string) => String(data.get(name) ?? "").trim();
  const password = String(data.get("password") ?? "");
  return {
    account: Boolean(
      text("full_name") && EMAIL.test(text("email")) && normalizeBdPhone(text("phone")) && password.length >= 8
    ),
    confirmed: password === data.get("confirm"),
    about: Boolean(
      text("profession") && (text("profession") !== "other" || text("profession_other")) && text("blood_group")
    ),
    trx: TRX_ID_PATTERN.test(text("trx_id").replace(/\s+/g, "")),
  };
}

const pickedFrom = (file: File): PickedFile => ({
  file,
  name: file.name,
  preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
});

export function JoinForm({ locale, settings }: { locale: "bn" | "en"; settings: MembershipSettings }) {
  const t = membershipCopy[locale];
  const router = useRouter();
  const requested = useSearchParams().get("plan");
  // Chosen on /membership/<plan>. A bare /join (the homepage button, the login
  // page) is a primary membership: the form no longer asks, and nobody should
  // land on a payment they didn't pick.
  const plan: MemberPlan = (memberPlans as readonly string[]).includes(requested ?? "") ? (requested as MemberPlan) : "free";
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [sentEmail, setSentEmail] = useState(false);
  const [photo, setPhoto] = useState<PickedFile | null>(null);
  const [docType, setDocType] = useState<IdDocumentType>("nid");
  const [doc, setDoc] = useState<PickedFile | null>(null);
  const [receipt, setReceipt] = useState<PickedFile | null>(null);
  const [months, setMonths] = useState(12);
  const [attempt, setAttempt] = useState(0);
  const [donation, setDonation] = useState("");
  const [progress, setProgress] = useState({ account: false, confirmed: false, about: false, trx: false });
  const [signedIn, setSignedIn] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const pay = membershipCopy[locale].pay;
  const identity = membershipCopy[locale].identity;
  const layout = membershipCopy[locale].joinLayout;
  const number = (n: number) => n.toLocaleString(locale === "bn" ? "bn-BD" : "en-IN");

  // A primary member gives four fields and a photo. Proof of identity, blood group
  // and profession are asked of paying members; a primary one adds them on
  // upgrading (needsCardDetails).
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

  // The site's Membership link opens this form for everyone, members included.
  // Read in the browser, so the page itself stays static.
  useEffect(() => {
    void createMemberClient()
      .auth.getSession()
      .then(({ data }) => setSignedIn(Boolean(data.session)));
  }, []);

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
    if (!EMAIL.test(email)) found.email = t.join.errEmail;
    else if (domainProblem?.kind === "typo") found.email = t.join.errEmailTypo(domainProblem.suggestion);
    else if (domainProblem?.kind === "disposable") found.email = t.join.errEmailDisposable;
    if (!phone) found.phone = t.join.errPhone;
    if (full && !profession) found.profession = t.involvement.errProfession;
    else if (profession === "other" && !professionOther) found.professionOther = t.involvement.errOther;
    if (!photo) found.photo = identity.errPhoto;
    if (full && !form.get("blood_group")) found.blood = t.join.errBlood;
    if (full && !doc) found.doc = identity.errDoc;
    if (password.length < 8) found.password = t.join.errPassword;
    else if (full && password !== confirm) found.confirm = t.join.errMatch;
    if (payNow && plan === "lifetime" && !(Number.isInteger(amount) && amount >= 1)) found.amount = t.join.errAmount;
    if (payNow && !TRX_ID_PATTERN.test(trxId)) found.trx = t.join.errTrx;
    if (payNow && !receipt) found.receipt = t.join.errReceipt;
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

    const supabase = createMemberClient();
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
    // No router.refresh() after it: the two together left the page on
    // "Registering…" for good, and the account page is never cached anyway.
    const finish = (path: string) => router.push(path);

    // Only now is there a signed-in folder to upload into. If anything below
    // fails, the account page asks for what is missing (its profile form
    // takes the same photo and document), so nothing is lost but a retry.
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

    // The money is already sent and the TrxID is what gets checked: a receipt
    // that won't upload must not hold up the payment.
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
  const accountDone = progress.account && (full ? progress.confirmed : Boolean(photo));
  const aboutDone = progress.about && Boolean(photo && doc);
  const paymentDone = progress.trx && Boolean(receipt && paidAmount);
  // In "Your details" for a primary member, with the card details for the others.
  const photoRow = (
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
  );

  return (
    <form
      ref={formRef}
      onSubmit={submit}
      onChange={(event) => {
        const key = errorOf[(event.target as HTMLElement & { name?: string }).name ?? ""];
        if (key && errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
        setProgress(readProgress(event.currentTarget));
      }}
      noValidate
      // Roomier controls than the rest of the site: this is its longest form.
      className="[&_input:not([type=radio],[type=checkbox],[type=file])]:h-12 [&_select]:h-12"
    >
      {signedIn && (
        <p className="flex flex-wrap items-center justify-between gap-x-4 border-b border-brand-200 bg-brand-50 px-4 py-1.5 text-sm text-brand-900 sm:px-8 lg:px-10">
          {layout.signedIn}
          <Link
            href={`/${locale}/account`}
            className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand-700 hover:underline"
          >
            {t.receipt.account}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </p>
      )}

      <div className="px-4 py-4 sm:px-8 sm:py-5 lg:px-10">
        <ChosenPlan locale={locale} plan={plan} price={planPrice[plan]} />
      </div>

      <PadSection id="join-account" title={layout.account} hint={layout.accountHint} done={accountDone && layout.done}>
        <div className={twoColumns}>
          <Field label={t.join.name} required error={errors.name}>
            {(props) => <Input {...props} name="full_name" autoComplete="name" maxLength={120} />}
          </Field>
          <Field label={t.join.phone} required error={errors.phone}>
            {(props) => (
              <Input {...props} name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="01*********" />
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
          {/* A paid plan asks for the photo with the card details below. */}
          {!full && <div className="md:col-span-2">{photoRow}</div>}
        </div>
      </PadSection>

      {full && (
        <PadSection id="join-about" title={layout.about} hint={layout.aboutHint} done={aboutDone && layout.done}>
          <div className={twoColumns}>
            <ProfessionField
              locale={locale}
              required
              icons={false}
              error={errors.profession}
              otherError={errors.professionOther}
            />
            <Field label={t.join.bloodGroup} required error={errors.blood}>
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
            <Field label={t.join.district}>
              {(props) => <DistrictPicker locale={locale} control={props} />}
            </Field>
            {photoRow}
            {/* NID first, as nearly everyone has one; the other two are for those who don't. */}
            <Field label={layout.proofLabel} required>
              {(props) => (
                <Select
                  {...props}
                  name="id_document_type"
                  value={docType}
                  onChange={(event) => setDocType(event.target.value as IdDocumentType)}
                >
                  {idDocumentTypes.map((option) => (
                    <option key={option} value={option}>
                      {idDocumentLabels[option][locale]}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <UploadRow
              {...fileLabels}
              locale={locale}
              label={idDocumentLabels[docType][locale]}
              required
              help={layout.proofHelp}
              icon={IdCard}
              accept={IMAGES_OR_PDF}
              picked={doc}
              error={errors.doc}
              onPick={(file) => pickFile(file, "doc")}
            />
          </div>
        </PadSection>
      )}

      {payNow && (
        <PadSection id="join-payment" title={layout.payment} hint={t.join.payHelp} done={paymentDone && layout.done}>
          {plan === "general" ? (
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

          {/* The amount reads first, so on a phone it comes above the code. */}
          <div className="overflow-hidden rounded-xl bg-brand-950 text-white sm:flex sm:flex-row-reverse">
            <div className="min-w-0 flex-1 space-y-3 p-5 pb-2 text-sm text-brand-100 sm:self-center sm:pb-5 sm:pl-3">
              <p aria-live="polite">
                <span className="block">{pay.amountDue}</span>
                <span className="block font-display text-5xl leading-tight text-white">
                  {paidAmount ? formatTaka(paidAmount, locale) : "৳ —"}
                </span>
                {plan === "general" && (
                  <span className="block">{pay.includesAdmission(formatTaka(settings.admission_fee, locale))}</span>
                )}
              </p>
              {settings.qr_image_url && <p className="border-t border-white/15 pt-3">{pay.scanHelp}</p>}
              {(settings.pay_to_name || settings.pay_to_number) && (
                <p>
                  {pay.payTo}: {settings.pay_to_name}
                  {settings.pay_to_name && settings.pay_to_number ? " · " : ""}
                  <span className="font-semibold text-white tabular-nums">{settings.pay_to_number}</span>
                </p>
              )}
              {instructions && <p className="whitespace-pre-line">{instructions}</p>}
            </div>
            {settings.qr_image_url && (
              // Large on purpose: the picture is the bank's whole poster,
              // and a phone has to read the small code in the middle of it.
              <a
                href={settings.qr_image_url}
                target="_blank"
                rel="noreferrer"
                aria-label={t.join.qrOpen}
                className="relative m-3 block h-72 shrink-0 overflow-hidden rounded-lg bg-white sm:size-72"
              >
                <Image
                  src={settings.qr_image_url}
                  alt="Bangla QR"
                  fill
                  sizes="288px"
                  unoptimized={!isOwnStorageUrl(settings.qr_image_url)}
                  className="object-contain p-1.5"
                />
              </a>
            )}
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
              required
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
        </PadSection>
      )}

      <div className="border-t border-ink-200 bg-surface-sunken px-4 py-6 sm:px-8 sm:py-8 lg:px-10">
        <div className="space-y-3 lg:ml-62">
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

          <Button
            type="submit"
            variant="accent"
            size="lg"
            className="h-auto min-h-14 w-full rounded-xl py-2 whitespace-normal shadow-md"
            disabled={pending}
          >
            {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {pending
              ? t.join.submitting
              : !full
                ? layout.submitFree
                : payNow && paidAmount
                  ? layout.submitPaid(formatTaka(paidAmount, locale))
                  : layout.submit}
          </Button>

          <p className="text-sm leading-relaxed text-ink-600">
            {!full ? layout.afterFree : payNow ? layout.afterPaid : layout.afterPayLater} {t.join.privacy}
          </p>

          <p className="text-sm text-ink-600">
            {t.page.haveAccount}{" "}
            <Link href={`/${locale}/login`} className="inline-flex min-h-11 items-center font-semibold text-brand-700 hover:underline">
              {t.page.login}
            </Link>
          </p>
        </div>
      </div>
    </form>
  );
}

// From md: in anything narrower an upload row has no room for its own text.
const twoColumns = "grid gap-x-5 gap-y-5 md:grid-cols-2";

/**
 * A part of the sheet: its name and what it is for on the left, the fields on
 * the right (stacked below lg). The tick appears once every required field in
 * it is filled, so a long form shows how far along it is.
 */
function PadSection({
  id,
  title,
  hint,
  done,
  children,
}: {
  id: string;
  title: string;
  hint?: string;
  /** The label of the tick, or false. */
  done?: string | false;
  children: React.ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="border-t border-ink-200 px-4 py-6 sm:px-8 sm:py-8 lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-x-10 lg:px-10"
    >
      <div className="mb-4 lg:mb-0">
        <h2 id={id} className="flex items-center gap-2 text-xl leading-snug text-brand-900">
          {title}
          {done && (
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-success text-white">
              <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
              <span className="sr-only">{done}</span>
            </span>
          )}
        </h2>
        {hint && <p className="mt-1 text-sm text-ink-600">{hint}</p>}
      </div>
      <div className="min-w-0 space-y-5">{children}</div>
    </section>
  );
}
