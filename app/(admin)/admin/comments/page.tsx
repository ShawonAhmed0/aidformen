import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { CommentModerationActions } from "@/components/admin/CommentModerationActions";
import { getCommentQueue, type CommentStatus } from "@/lib/content/comments";
import { getAdminLocale } from "@/lib/i18n/admin-server";
import { archiveEntryHref, sectionForContentType } from "@/lib/types/archive";
import { cn } from "@/lib/utils";

const statuses: CommentStatus[] = ["pending", "approved", "rejected"];

const copy = {
  bn: {
    title: "মন্তব্য",
    intro: "মিডিয়া সেন্টার ও গবেষণা পোস্টে সদস্যদের মন্তব্য। প্রকাশ না করা পর্যন্ত কোনো মন্তব্য সাইটে দেখা যায় না।",
    tabs: { pending: "অনুমোদন বাকি", approved: "প্রকাশিত", rejected: "প্রকাশ করা হয়নি" },
    empty: {
      pending: "অনুমোদনের অপেক্ষায় কোনো মন্তব্য নেই।",
      approved: "এখনো কোনো মন্তব্য প্রকাশিত হয়নি।",
      rejected: "এমন কোনো মন্তব্য নেই।",
    },
    on: "পোস্ট",
    member: "সদস্যের প্রোফাইল",
    deleted: "(পোস্টটি মুছে ফেলা হয়েছে)",
    failed: "মন্তব্যগুলো পড়া যায়নি। পাতাটি আবার লোড করুন।",
  },
  en: {
    title: "Comments",
    intro: "Members' comments on Media Center and Research posts. Nothing shows on the site until it is published.",
    tabs: { pending: "To approve", approved: "Published", rejected: "Not published" },
    empty: {
      pending: "No comments are waiting.",
      approved: "No comments published yet.",
      rejected: "No such comments.",
    },
    on: "Post",
    member: "Member profile",
    deleted: "(post deleted)",
    failed: "Could not read the comments. Reload the page.",
  },
};

export default async function AdminCommentsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ status: requested }, locale] = await Promise.all([searchParams, getAdminLocale()]);
  const t = copy[locale];
  const status: CommentStatus = statuses.includes(requested as CommentStatus) ? (requested as CommentStatus) : "pending";
  const comments = await getCommentQueue(status);
  const date = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Dhaka",
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl tracking-tight text-ink-900">{t.title}</h1>
        <p className="mt-1.5 text-sm text-ink-500">{t.intro}</p>
      </div>

      <nav className="flex flex-wrap gap-2" aria-label={t.title}>
        {statuses.map((s) => (
          <Link
            key={s}
            href={s === "pending" ? "/admin/comments" : `/admin/comments?status=${s}`}
            aria-current={s === status ? "page" : undefined}
            className={cn(
              "inline-flex h-11 items-center rounded-full px-4 text-sm font-medium transition-ui",
              s === status ? "bg-brand-800 text-white" : "bg-surface-sunken text-ink-700 hover:bg-brand-50 hover:text-brand-800"
            )}
          >
            {t.tabs[s]}
          </Link>
        ))}
      </nav>

      {comments === null ? (
        <p className="rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger">{t.failed}</p>
      ) : comments.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink-300 bg-surface px-4 py-10 text-center text-sm text-ink-500">
          {t.empty[status]}
        </p>
      ) : (
        <ul className="space-y-4">
          {comments.map((comment) => (
            <li key={comment.id} className="space-y-3 rounded-xl border border-ink-200 bg-surface p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <Link
                  href={`/admin/members/${comment.member_id}`}
                  className="font-semibold text-ink-900 hover:text-brand-800 hover:underline"
                  title={t.member}
                >
                  {comment.author_name}
                </Link>
                <time dateTime={comment.created_at} className="text-xs text-ink-500">
                  {date.format(new Date(comment.created_at))}
                </time>
              </div>
              <p className="whitespace-pre-line text-ink-800">{comment.body}</p>
              <p className="text-sm text-ink-500">
                {t.on}:{" "}
                {comment.entry ? (
                  <a
                    href={archiveEntryHref("bn", {
                      slug: comment.entry.slug,
                      // The content type decides the section; the stored column isn't trusted.
                      section: sectionForContentType[comment.entry.content_type] ?? "press_media",
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                  >
                    {comment.entry.heading}
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                ) : (
                  t.deleted
                )}
              </p>
              <CommentModerationActions commentId={comment.id} status={status} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
