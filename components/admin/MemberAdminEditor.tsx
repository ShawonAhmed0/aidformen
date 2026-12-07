"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { adminUpdateMember } from "@/lib/actions/members";
import { memberPlans, planLabels, type MemberPlan, type MemberRow } from "@/lib/types/members";
import { Button } from "@/components/ui/button";
import { useAdminLocale } from "./AdminLocale";

const copy = {
  bn: {
    title: "প্রশাসকের সম্পাদনা",
    hint: "নগদে বা সাইটের বাইরে নেওয়া চাঁদা এখানে লিপিবদ্ধ করুন। সাধারণ বা আজীবন সদস্যপদ দিলে সদস্য নম্বর দেওয়া হয়।",
    plan: "সদস্যপদ",
    expires: "মেয়াদ শেষের তারিখ",
    designation: "পদবি (বাংলা)",
    designationEn: "পদবি (ইংরেজি)",
    designationPlaceholder: "যেমন: সদস্য, স্বেচ্ছাসেবক, জেলা সমন্বয়ক",
    save: "সংরক্ষণ করুন",
    saved: "সংরক্ষিত হয়েছে।",
  },
  en: {
    title: "Administrator edit",
    hint: "Record dues taken in cash or outside the site here. Giving a general or lifetime membership also gives a member ID.",
    plan: "Membership",
    expires: "Valid until",
    designation: "Designation (Bengali)",
    designationEn: "Designation (English)",
    designationPlaceholder: "e.g. Member, Volunteer, District coordinator",
    save: "Save",
    saved: "Saved.",
  },
};

const fieldClass =
  "mt-1.5 h-11 w-full rounded-lg border border-input bg-surface px-3 text-sm text-foreground outline-none transition-ui hover:border-ink-400 focus:border-brand-600";

/** The Dhaka calendar date of a timestamp, for a date input. */
function dhakaDate(iso: string | null) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date(iso));
}

export function MemberAdminEditor({ member }: { member: MemberRow }) {
  const locale = useAdminLocale();
  const t = copy[locale];
  const router = useRouter();
  const [plan, setPlan] = useState<MemberPlan>(member.plan);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        form.set("id", member.id);
        startTransition(async () => {
          const result = await adminUpdateMember(form);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success(t.saved);
          router.refresh();
        });
      }}
    >
      <div>
        <h2 className="text-base font-semibold text-ink-900">{t.title}</h2>
        <p className="mt-1 text-sm text-ink-500">{t.hint}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-ink-700">
          {t.plan}
          <select
            name="plan"
            value={plan}
            onChange={(event) => setPlan(event.target.value as MemberPlan)}
            className={fieldClass}
          >
            {memberPlans.map((p) => (
              <option key={p} value={p}>
                {planLabels[p][locale]}
              </option>
            ))}
          </select>
        </label>
        {plan === "general" && (
          <label className="text-sm font-medium text-ink-700">
            {t.expires}
            <input type="date" name="expires_at" defaultValue={dhakaDate(member.expires_at)} required className={fieldClass} />
          </label>
        )}
        <label className="text-sm font-medium text-ink-700">
          {t.designation}
          <input
            name="designation"
            defaultValue={member.designation ?? ""}
            maxLength={80}
            placeholder={t.designationPlaceholder}
            className={fieldClass}
          />
        </label>
        <label className="text-sm font-medium text-ink-700">
          {t.designationEn}
          <input name="designation_en" defaultValue={member.designation_en ?? ""} maxLength={80} className={fieldClass} />
        </label>
      </div>
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {t.save}
      </Button>
    </form>
  );
}
