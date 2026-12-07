"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Check, Loader2, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { deleteArchiveComment, moderateArchiveComment } from "@/lib/actions/comments";
import type { CommentStatus } from "@/lib/content/comments";
import { Button } from "@/components/ui/button";
import { useAdminLocale } from "./AdminLocale";

const copy = {
  bn: {
    approve: "প্রকাশ করুন",
    reject: "প্রকাশ করবেন না",
    unpublish: "প্রকাশ বন্ধ করুন",
    remove: "মুছে ফেলুন",
    confirmRemove: "মন্তব্যটি স্থায়ীভাবে মুছে ফেলবেন? এটি ফেরানো যাবে না।",
    approved: "মন্তব্য প্রকাশিত হয়েছে।",
    rejected: "মন্তব্য প্রকাশ করা হয়নি।",
    removed: "মন্তব্য মুছে ফেলা হয়েছে।",
  },
  en: {
    approve: "Publish",
    reject: "Don't publish",
    unpublish: "Unpublish",
    remove: "Delete",
    confirmRemove: "Delete this comment for good? This can't be undone.",
    approved: "Comment published.",
    rejected: "Comment not published.",
    removed: "Comment deleted.",
  },
};

export function CommentModerationActions({ commentId, status }: { commentId: string; status: CommentStatus }) {
  const t = copy[useAdminLocale()];
  const router = useRouter();
  const [pending, startTransition] = useTransition();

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

  return (
    <div className="flex flex-wrap gap-2">
      {status !== "approved" && (
        <Button
          type="button"
          disabled={pending}
          onClick={() => run(() => moderateArchiveComment(commentId, "approved"), t.approved)}
        >
          {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Check aria-hidden="true" />}
          {t.approve}
        </Button>
      )}
      {status !== "rejected" && (
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => run(() => moderateArchiveComment(commentId, "rejected"), t.rejected)}
        >
          <X aria-hidden="true" />
          {status === "approved" ? t.unpublish : t.reject}
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        disabled={pending}
        onClick={() => {
          if (window.confirm(t.confirmRemove)) run(() => deleteArchiveComment(commentId), t.removed);
        }}
      >
        <Trash2 aria-hidden="true" />
        {t.remove}
      </Button>
    </div>
  );
}
