"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { approveMemberPayment, rejectMemberPayment } from "@/lib/actions/members";
import { Button } from "@/components/ui/button";
import { useAdminLocale } from "./AdminLocale";

const copy = {
  bn: {
    approve: "গ্রহণ করুন",
    reject: "ফেরত দিন",
    reason: "ফেরত দেওয়ার কারণ (সদস্য দেখতে পাবেন)",
    reasonPlaceholder: "যেমন: স্ক্রিনশট অস্পষ্ট / টাকার পরিমাণ মেলেনি",
    confirmReject: "ফেরত নিশ্চিত করুন",
    cancel: "বাতিল",
    approved: "পেমেন্ট গৃহীত হয়েছে। সদস্যপদ সক্রিয় হয়েছে।",
    rejected: "পেমেন্ট ফেরত দেওয়া হয়েছে।",
  },
  en: {
    approve: "Accept",
    reject: "Return",
    reason: "Reason for returning it (the member sees this)",
    reasonPlaceholder: "e.g. Screenshot unclear / amount doesn't match",
    confirmReject: "Confirm return",
    cancel: "Cancel",
    approved: "Payment accepted. The membership is now active.",
    rejected: "Payment returned.",
  },
};

export function PaymentReviewActions({ paymentId }: { paymentId: string }) {
  const t = copy[useAdminLocale()];
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");

  const run = (action: () => Promise<{ ok: boolean; error?: string }>, success: string) =>
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(success);
      router.refresh();
    });

  if (rejecting) {
    return (
      <div className="w-full space-y-2">
        <label className="block text-sm font-medium text-ink-700">
          {t.reason}
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            rows={2}
            placeholder={t.reasonPlaceholder}
            className="mt-1.5 w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm outline-none transition-ui hover:border-ink-400 focus:border-brand-600"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="danger"
            disabled={pending}
            onClick={() => run(() => rejectMemberPayment(paymentId, reason), t.rejected)}
          >
            {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {t.confirmReject}
          </Button>
          <Button type="button" variant="ghost" disabled={pending} onClick={() => setRejecting(false)}>
            {t.cancel}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="button" disabled={pending} onClick={() => run(() => approveMemberPayment(paymentId), t.approved)}>
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Check aria-hidden="true" />}
        {t.approve}
      </Button>
      <Button type="button" variant="outline" disabled={pending} onClick={() => setRejecting(true)}>
        <X aria-hidden="true" />
        {t.reject}
      </Button>
    </div>
  );
}
