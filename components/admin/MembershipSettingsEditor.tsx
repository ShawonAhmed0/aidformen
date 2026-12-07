"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { updateMembershipSettings } from "@/lib/actions/members";
import type { MembershipSettings } from "@/lib/types/members";
import { Button } from "@/components/ui/button";
import { useAdminLocale } from "./AdminLocale";
import { BilingualField } from "./BilingualField";
import { ImagePicker } from "./ImagePicker";

const copy = {
  bn: {
    fees: "ফি (টাকা)",
    admission: "ভর্তি ফি",
    monthly: "মাসিক চাঁদা",
    yearly: "বার্ষিক চাঁদা",
    feesHint: "নতুন জমা দেওয়া পেমেন্টে প্রযোজ্য হবে। আগে জমা পড়াগুলোর পরিমাণ বদলায় না।",
    payment: "পেমেন্ট গ্রহণ",
    qr: "বাংলা QR কোড",
    qrHelp: "আপনার মার্চেন্ট বা ব্যাংকের দেওয়া বাংলা QR-এর ছবি। পরিষ্কার, পুরো কোডসহ।",
    payToName: "প্রাপকের নাম",
    payToNumber: "প্রাপকের নম্বর / অ্যাকাউন্ট",
    instructions: "নির্দেশনা (ঐচ্ছিক)",
    instructionsPlaceholder: "যেমন: রেফারেন্সে আপনার মোবাইল নম্বর লিখুন।",
    save: "সংরক্ষণ করুন",
    saved: "সংরক্ষিত হয়েছে।",
  },
  en: {
    fees: "Fees (taka)",
    admission: "Admission fee",
    monthly: "Monthly dues",
    yearly: "Yearly dues",
    feesHint: "Applies to payments submitted from now on. Payments already submitted keep their amount.",
    payment: "Receiving payments",
    qr: "Bangla QR code",
    qrHelp: "The Bangla QR image from your merchant account or bank. Clear, with the whole code.",
    payToName: "Recipient name",
    payToNumber: "Recipient number / account",
    instructions: "Instructions (optional)",
    instructionsPlaceholder: "e.g. Put your mobile number in the reference.",
    save: "Save",
    saved: "Saved.",
  },
};

const fieldClass =
  "mt-1.5 h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground outline-none transition-ui hover:border-ink-400 focus:border-brand-600";

export function MembershipSettingsEditor({ settings }: { settings: MembershipSettings }) {
  const t = copy[useAdminLocale()];
  const [qr, setQr] = useState(settings.qr_image_url ?? "");
  const [instructions, setInstructions] = useState(settings.instructions ?? "");
  const [instructionsEn, setInstructionsEn] = useState(settings.instructions_en ?? "");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        form.set("qr_image_url", qr);
        form.set("instructions", instructions);
        form.set("instructions_en", instructionsEn);
        startTransition(async () => {
          const result = await updateMembershipSettings(form);
          if (!result.ok) toast.error(result.error);
          else toast.success(t.saved);
        });
      }}
    >
      <section className="space-y-4 rounded-xl border border-ink-200 bg-surface p-5 shadow-xs">
        <div>
          <h2 className="text-base font-semibold text-ink-900">{t.fees}</h2>
          <p className="mt-1 text-sm text-ink-500">{t.feesHint}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {(
            [
              ["admission_fee", t.admission, settings.admission_fee, 0],
              ["monthly_fee", t.monthly, settings.monthly_fee, 1],
              ["yearly_fee", t.yearly, settings.yearly_fee, 1],
            ] as const
          ).map(([name, label, value, min]) => (
            <label key={name} className="text-sm font-medium text-ink-700">
              {label}
              <input
                type="number"
                name={name}
                defaultValue={value}
                min={min}
                step={1}
                required
                inputMode="numeric"
                className={fieldClass}
              />
            </label>
          ))}
        </div>
      </section>

      <section className="space-y-5 rounded-xl border border-ink-200 bg-surface p-5 shadow-xs">
        <h2 className="text-base font-semibold text-ink-900">{t.payment}</h2>
        <ImagePicker
          label={t.qr}
          helper={t.qrHelp}
          value={qr}
          onChange={(url) => setQr(url ?? "")}
          folder="documents"
          aspect="square"
          fit="contain"
          className="max-w-xs"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-ink-700">
            {t.payToName}
            <input name="pay_to_name" defaultValue={settings.pay_to_name ?? ""} maxLength={120} className={fieldClass} />
          </label>
          <label className="text-sm font-medium text-ink-700">
            {t.payToNumber}
            <input name="pay_to_number" defaultValue={settings.pay_to_number ?? ""} maxLength={60} className={fieldClass} />
          </label>
        </div>
        <BilingualField
          label={t.instructions}
          multiline
          rows={3}
          value={instructions}
          onChange={setInstructions}
          valueEn={instructionsEn}
          onChangeEn={setInstructionsEn}
          placeholder={t.instructionsPlaceholder}
        />
      </section>

      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {t.save}
      </Button>
    </form>
  );
}
