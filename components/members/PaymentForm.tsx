"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FileText, Loader2, QrCode, Receipt, Upload } from "lucide-react";
import { toast } from "sonner";

import { discardPaymentScreenshot, submitMemberPayment } from "@/lib/actions/members";
import { isOwnStorageUrl } from "@/lib/images/own-storage";
import { formatTaka, membershipCopy } from "@/lib/i18n/membership";
import { uploadPaymentProof } from "@/lib/supabase/member-upload";
import {
  generalPlanAmount,
  paymentMethodLabels,
  paymentMethods,
  type MembershipSettings,
  type PaidPlan,
} from "@/lib/types/members";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "./Select";

type Proof = { path: string; name: string; preview: string | null };

/**
 * Pay with Bangla QR, then send the transaction ID and a screenshot for an
 * administrator to check. The amount shown is for the member's convenience;
 * the database prices the payment again when it is stored.
 */
export function PaymentForm({
  locale,
  settings,
  plans,
  defaultPlan,
  withAdmission,
}: {
  locale: "bn" | "en";
  settings: MembershipSettings;
  /** What this member may pay for now: general and/or lifetime. */
  plans: PaidPlan[];
  defaultPlan: PaidPlan;
  /** First paid plan: the admission fee is added. */
  withAdmission: boolean;
}) {
  const t = membershipCopy[locale].pay;
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [plan, setPlan] = useState<PaidPlan>(plans.includes(defaultPlan) ? defaultPlan : plans[0]);
  const [months, setMonths] = useState(12);
  const [proof, setProof] = useState<Proof | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState(false);
  const number = (n: number) => n.toLocaleString(locale === "bn" ? "bn-BD" : "en-IN");

  const due = generalPlanAmount(settings, months, withAdmission);
  const instructions = locale === "en" ? settings.instructions_en || settings.instructions : settings.instructions;

  const pickProof = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    const result = await uploadPaymentProof(file, locale);
    setUploading(false);
    if (fileInput.current) fileInput.current.value = "";
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    // The one it replaces was never submitted; don't leave it in storage.
    if (proof) void discardPaymentScreenshot(proof.path);
    setProof({
      path: result.path,
      name: file.name,
      preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
    });
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!proof) {
      toast.error(t.errScreenshot);
      return;
    }
    const form = new FormData(event.currentTarget);
    form.set("locale", locale);
    form.set("plan", plan);
    form.set("months", String(months));
    form.set("screenshot_path", proof.path);
    setPending(true);
    const result = await submitMemberPayment(form);
    if (!result.ok) {
      setPending(false);
      toast.error(result.error);
      return;
    }
    // Without router.refresh(): called together, the page never changed.
    router.push(`/${locale}/account${result.data ? `/receipt/${result.data.id}` : ""}`);
  };

  return (
    <form onSubmit={submit} className="space-y-7">
      {plans.length > 1 && (
        <fieldset>
          <legend className="text-sm font-medium text-ink-800">{t.plan}</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {plans.map((option) => (
              <label
                key={option}
                className={cn(
                  "flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-4 py-2.5 text-sm font-medium transition-ui",
                  plan === option ? "border-brand-700 bg-brand-50 text-brand-900" : "border-ink-200 hover:border-brand-300"
                )}
              >
                <input
                  type="radio"
                  name="plan_choice"
                  checked={plan === option}
                  onChange={() => setPlan(option)}
                  className="size-4 accent-brand-800"
                />
                {option === "general" ? t.general : t.lifetime}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {plan === "general" ? (
        <div className="grid items-end gap-5 sm:grid-cols-2">
          <Field label={t.months}>
            {(props) => (
              <Select {...props} value={months} onChange={(event) => setMonths(Number(event.target.value))}>
                <option value={12}>{t.yearOption} — {formatTaka(settings.yearly_fee, locale)}</option>
                {Array.from({ length: 11 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {t.monthOption(number(n))} — {formatTaka(settings.monthly_fee * n, locale)}
                  </option>
                ))}
              </Select>
            )}
          </Field>
          <div className="rounded-lg bg-brand-50 px-4 py-2.5" aria-live="polite">
            <span className="block text-xs font-medium text-brand-800">{t.amountDue}</span>
            <span className="block font-display text-2xl text-brand-900">{formatTaka(due, locale)}</span>
            {withAdmission && (
              <span className="block text-xs text-brand-800">
                {t.includesAdmission(formatTaka(settings.admission_fee, locale))}
              </span>
            )}
          </div>
        </div>
      ) : (
        <Field label={t.donation} helper={t.donationHelp} required>
          {(props) => <Input {...props} name="amount" type="number" inputMode="numeric" min={1} step={1} />}
        </Field>
      )}

      <section className="space-y-3 rounded-xl border border-ink-200 p-4 sm:p-5">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-ink-900">
          <QrCode className="size-4 text-brand-700" aria-hidden="true" />
          {t.scanTitle}
        </h4>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {settings.qr_image_url ? (
            <a
              href={settings.qr_image_url}
              target="_blank"
              rel="noreferrer"
              className="relative block size-52 shrink-0 overflow-hidden rounded-lg border border-ink-200 bg-white"
            >
              <Image
                src={settings.qr_image_url}
                alt="Bangla QR"
                fill
                sizes="208px"
                unoptimized={!isOwnStorageUrl(settings.qr_image_url)}
                className="object-contain p-2"
              />
            </a>
          ) : (
            <p className="rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning">{t.noQr(Boolean(settings.pay_to_number))}</p>
          )}
          <div className="space-y-2 text-sm text-ink-700">
            <p>{t.scanHelp}</p>
            {(settings.pay_to_name || settings.pay_to_number) && (
              <p>
                <span className="font-medium text-ink-900">{t.payTo}:</span> {settings.pay_to_name}
                {settings.pay_to_name && settings.pay_to_number ? " · " : ""}
                <span className="font-semibold tabular-nums">{settings.pay_to_number}</span>
              </p>
            )}
            {instructions && <p className="whitespace-pre-line text-ink-600">{instructions}</p>}
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-ink-900">
          <Receipt className="size-4 text-brand-700" aria-hidden="true" />
          {t.proofTitle}
        </h4>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={t.method} required>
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
          <Field label={t.paidFrom}>
            {(props) => <Input {...props} name="paid_from" inputMode="tel" maxLength={40} />}
          </Field>
          <Field label={t.trxId} helper={t.trxHelp} required className="sm:col-span-2">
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

        <div className="space-y-2">
          <span className="block text-sm font-medium text-ink-800">
            {t.screenshot}
            <span className="text-danger" aria-hidden="true">*</span>
          </span>
          <div className="flex flex-wrap items-center gap-3">
            {proof &&
              (proof.preview ? (
                // A local object URL of the picked file: next/image can't load it.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={proof.preview} alt="" className="h-24 w-auto rounded-lg border border-ink-200 object-contain" />
              ) : (
                <span className="inline-flex h-11 items-center gap-2 rounded-lg bg-surface-sunken px-3 text-sm text-ink-700">
                  <FileText className="size-4" aria-hidden="true" />
                  {proof.name}
                </span>
              ))}
            <Button type="button" variant="outline" disabled={uploading} onClick={() => fileInput.current?.click()}>
              {uploading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
              {proof ? t.screenshotReplace : t.screenshotPick}
            </Button>
          </div>
          <p className="text-xs text-ink-500">{t.screenshotHelp}</p>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => void pickProof(event.target.files?.[0])}
          />
        </div>
      </section>

      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={pending || uploading}>
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {pending ? t.submitting : t.submit}
      </Button>
    </form>
  );
}
