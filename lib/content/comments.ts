import "server-only";

import { createPublicClient } from "@/lib/supabase/public";
import type { ArchiveContentType } from "@/lib/types/archive";
import { createClient } from "@/lib/supabase/server";
import { cachedPublic, contentTags, throwIf } from "./cache";

export type PublicComment = {
  id: string;
  author_name: string;
  author_name_en: string | null;
  body: string;
  created_at: string;
};

/**
 * Approved comments of one post, shared across visitors. One cache entry per
 * post, kept out of getArchiveEntries so comments never push that entry past
 * Next's per-entry size limit. Expired by moderation (contentTags.comments).
 */
export const getApprovedComments = cachedPublic(
  "getApprovedComments",
  async (entryId: string): Promise<PublicComment[]> => {
    const { data, error } = await createPublicClient().rpc("approved_archive_comments", { p_entry: entryId });
    throwIf("approved_archive_comments", error);
    return (data as PublicComment[] | null) ?? [];
  },
  [contentTags.comments],
  []
);

export type CommentStatus = "pending" | "approved" | "rejected";

export type QueuedComment = PublicComment & {
  status: CommentStatus;
  member_id: string;
  reviewed_at: string | null;
  entry: { heading: string; slug: string; content_type: ArchiveContentType } | null;
};

/**
 * For moderation: read with the admin's session, never cached. null means the
 * read failed, so the page can say so instead of showing an empty queue.
 */
export async function getCommentQueue(status: CommentStatus): Promise<QueuedComment[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("archive_comments")
    .select(
      "id, author_name, author_name_en, body, created_at, status, member_id, reviewed_at, entry:archive_entries(heading, slug, content_type)"
    )
    .eq("status", status)
    .order("created_at", { ascending: status === "pending" })
    .limit(200);
  if (error) {
    console.warn("[comments] queue:", error.message);
    return null;
  }
  return (data as unknown as QueuedComment[] | null) ?? [];
}

export async function getPendingCommentCount(): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("archive_comments")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  return count ?? 0;
}
