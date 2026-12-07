"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { reissueMemberCard } from "@/lib/actions/members";
import { Button } from "@/components/ui/button";
import { useAdminLocale } from "./AdminLocale";

const copy = {
  bn: {
    label: "হারানো কার্ড: নতুন QR দিন",
    confirm: "পুরোনো কার্ডের QR আর যাচাই হবে না। সদস্যকে নতুন কার্ড ডাউনলোড করতে হবে। চালিয়ে যাবেন?",
    done: "নতুন QR দেওয়া হয়েছে। পুরোনো কার্ড আর যাচাই হবে না।",
  },
  en: {
    label: "Lost card: issue a new QR",
    confirm: "The old card's QR will stop verifying, and the member must download the card again. Continue?",
    done: "New QR issued. The old card no longer verifies.",
  },
};

export function ReissueCardButton({ memberId }: { memberId: string }) {
  const t = copy[useAdminLocale()];
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(t.confirm)) return;
        startTransition(async () => {
          const result = await reissueMemberCard(memberId);
          if (!result.ok) {
            toast.error(result.error);
            return;
          }
          toast.success(t.done);
          router.refresh();
        });
      }}
    >
      {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}
      {t.label}
    </Button>
  );
}
