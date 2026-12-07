import { MessageSquare } from "lucide-react";

import { getApprovedComments } from "@/lib/content/comments";
import { commentsCopy } from "@/lib/i18n/comments";
import { formatDhakaDate } from "@/lib/i18n/membership";
import { CommentComposer } from "./CommentComposer";

/** Approved comments (cached with the post) and the members' comment box. */
export async function ArchiveComments({ entryId, locale }: { entryId: string; locale: "bn" | "en" }) {
  const t = commentsCopy[locale];
  const comments = await getApprovedComments(entryId);
  const number = (n: number) => n.toLocaleString(locale === "bn" ? "bn-BD" : "en-IN");

  return (
    <section aria-labelledby="comments-heading" className="space-y-5 border-t border-ink-200 pt-8" data-print-hide>
      <h2 id="comments-heading" className="flex items-center gap-2 text-xl text-ink-900">
        <MessageSquare className="size-5 text-brand-700" aria-hidden="true" />
        {t.title}
        {comments.length > 0 && (
          <span className="text-base font-normal text-ink-500">· {t.count(number(comments.length))}</span>
        )}
      </h2>

      {comments.length === 0 ? (
        <p className="text-sm text-ink-500">{t.empty}</p>
      ) : (
        <ol className="space-y-4">
          {comments.map((comment) => {
            const name = locale === "en" ? comment.author_name_en || comment.author_name : comment.author_name;
            return (
              <li key={comment.id} className="rounded-xl border border-ink-200 bg-surface p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-semibold text-ink-900">{name}</span>
                  <time dateTime={comment.created_at} className="text-xs text-ink-500">
                    {formatDhakaDate(comment.created_at, locale)}
                  </time>
                </div>
                {/* Text node, never HTML: comments are member-written. */}
                <p className="mt-1.5 whitespace-pre-line text-ink-700">{comment.body}</p>
              </li>
            );
          })}
        </ol>
      )}

      <CommentComposer entryId={entryId} locale={locale} />
    </section>
  );
}
