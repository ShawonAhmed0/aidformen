import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { cachedPublic, contentTags, throwIf } from "./cache";
import {
  sectionForContentType,
  type ArchiveContentType,
  type ArchiveSection,
  type ArchiveAttachment,
  type ArchiveEntry,
  type ArchivePhoto,
  readArchiveItems,
  readArchiveSources,
} from "@/lib/types/archive";

/**
 * Read side of the archive.
 *
 * Same contract as lib/content/queries.ts: errors are logged and swallowed so a
 * missing table or a wrong policy renders the empty state instead of a 500.
 * Public reads are cached across visitors under the `archive` tag, which every
 * archive save expires; the admin read stays per-request with the session.
 *
 * Entries and photos are fetched separately and stitched here rather than with
 * an embedded select. The nested form returns the child rows unordered per
 * parent, which shuffled galleries between renders.
 */

function warn(scope: string, error: { message: string } | null) {
  if (error) console.warn(`[archive] ${scope}: ${error.message}`);
}

type EntryRow = Omit<ArchiveEntry, "photos" | "attachments">;

/**
 * New application code can be deployed a few minutes before migration 0012 is
 * applied. PostgREST simply omits columns that do not yet exist from `select
 * *`, so normalize those legacy rows here instead of letting the public cards
 * or the admin editor read `undefined` values.
 */
function normalizeEntryRow(row: EntryRow): EntryRow {
  return {
    ...row,
    slug: row.slug || `archive-${row.id.slice(0, 8)}`,
    section: row.section || "press_media",
    content_type: row.content_type || "event",
    event_status: row.event_status ?? null,
    notice_body: row.notice_body ?? null,
    notice_body_en: row.notice_body_en ?? null,
    post_event_body: row.post_event_body ?? null,
    post_event_body_en: row.post_event_body_en ?? null,
    press_release_body: row.press_release_body ?? null,
    press_release_body_en: row.press_release_body_en ?? null,
    press_release_url: row.press_release_url ?? null,
    hd_photos_url: row.hd_photos_url ?? null,
    raw_video_url: row.raw_video_url ?? null,
    audio_url: row.audio_url ?? null,
    source_name: row.source_name ?? null,
    source_name_en: row.source_name_en ?? null,
    source_url: row.source_url ?? null,
    pdfs: readArchiveItems(row.pdfs),
    videos: readArchiveItems(row.videos, row.video_url),
    audios: readArchiveItems(row.audios, row.audio_url),
    sources: readArchiveSources(row.sources, {
      source_name: row.source_name ?? null,
      source_name_en: row.source_name_en ?? null,
      source_url: row.source_url ?? null,
    }),
  };
}

/** `strict` (public, cached reads) throws on a failed child read instead of
 * degrading, so a half-loaded post is never stored in the shared cache. */
async function withRelations(
  rows: EntryRow[],
  supabase: SupabaseClient,
  strict = false
): Promise<ArchiveEntry[]> {
  if (rows.length === 0) return [];

  const normalizedRows = rows.map(normalizeEntryRow);

  const ids = normalizedRows.map((row) => row.id);
  const [photosResult, attachmentsResult] = await Promise.all([
    supabase
      .from("archive_media")
      .select("*")
      .in("entry_id", ids)
      .order("sort_order", { ascending: true }),
    // Migration 0016 can land shortly after the application during a rolling
    // deploy. A missing relation deliberately degrades to no attachments.
    supabase
      .from("archive_attachments")
      .select("*")
      .in("entry_id", ids)
      .order("sort_order", { ascending: true }),
  ]);

  if (strict) {
    throwIf("archive_media", photosResult.error);
    throwIf("archive_attachments", attachmentsResult.error);
  }
  warn("archive_media", photosResult.error);
  warn("archive_attachments", attachmentsResult.error);

  const byEntry = new Map<string, ArchivePhoto[]>();
  for (const photo of (photosResult.data as ArchivePhoto[] | null) ?? []) {
    const list = byEntry.get(photo.entry_id);
    if (list) list.push(photo);
    else byEntry.set(photo.entry_id, [photo]);
  }

  const attachmentsByEntry = new Map<string, ArchiveAttachment[]>();
  for (const attachment of
    (attachmentsResult.data as ArchiveAttachment[] | null) ?? []) {
    const list = attachmentsByEntry.get(attachment.entry_id);
    if (list) list.push(attachment);
    else attachmentsByEntry.set(attachment.entry_id, [attachment]);
  }

  return normalizedRows.map((row) => ({
    ...row,
    photos: byEntry.get(row.id) ?? [],
    attachments: attachmentsByEntry.get(row.id) ?? [],
  }));
}

export const getArchiveEntries = cachedPublic(
  "getArchiveEntries",
  async (): Promise<ArchiveEntry[]> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("archive_entries")
      .select("*")
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    throwIf("archive_entries", error);
    return withRelations((data as EntryRow[] | null) ?? [], supabase, true);
  },
  [contentTags.archive],
  []
);

/**
 * A small set for the detail-page suggestions rail. Only entries from the same
 * public section qualify; within it the same content type and category rank
 * first, and newest first breaks ties.
 */
export async function getRelatedArchiveEntries(
  current: ArchiveEntry,
  limit = 4
): Promise<ArchiveEntry[]> {
  // Drawn from the cached list of published entries rather than a query of
  // its own, newest first: one cached read serves every article page.
  const candidates = (await getArchiveEntries())
    .filter((entry) => entry.id !== current.id)
    .sort(
      (a, b) =>
        (b.event_date ?? "").localeCompare(a.event_date ?? "") ||
        b.created_at.localeCompare(a.created_at)
    );
  // Same public section only: the aside's "view all" link points at this
  // entry's section, and a Media Center item under "View all research" read
  // as a mistake.
  const section = sectionForContentType[current.content_type];

  return candidates
    .filter((entry) => sectionForContentType[entry.content_type] === section)
    .map((entry, index) => ({
      entry,
      index,
      score:
        (entry.content_type === current.content_type ? 2 : 0) +
        (entry.category && entry.category === current.category ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map(({ entry }) => entry);
}

/**
 * Admin read — includes unpublished entries. RLS still enforces the admin check;
 * this differs only in not filtering by is_published.
 */
export const getAllArchiveEntries = cache(async (): Promise<ArchiveEntry[]> => {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("archive_entries")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  warn("admin:archive_entries", error);
  return withRelations((data as EntryRow[] | null) ?? [], supabase);
});

/** One published entry for the server-rendered, shareable detail route. */
export const getArchiveEntryBySlug = cachedPublic(
  "getArchiveEntryBySlug",
  async (slug: string): Promise<ArchiveEntry | null> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("archive_entries")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    // A failed read throws (and so isn't cached); a missing slug is a real
    // answer and caches as null until the next archive save.
    throwIf("archive_entry_by_slug", error);
    if (!data) return null;

    const [entry] = await withRelations([data as EntryRow], supabase, true);
    return entry ?? null;
  },
  [contentTags.archive],
  null
);

/**
 * Where a short share link leads: the one published post whose id begins with
 * the 8-character code. A range on the primary key rather than a scan of the
 * cached post list, which stops caching once it grows past ~2 MB. Two matches
 * (vanishingly rare) count as none, so a link never opens the wrong post.
 */
export const getArchiveEntryPathByCode = cachedPublic(
  "getArchiveEntryPathByCode",
  async (code: string): Promise<{ section: ArchiveSection; slug: string } | null> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("archive_entries")
      .select("id, slug, content_type")
      .eq("is_published", true)
      .gte("id", `${code}-0000-0000-0000-000000000000`)
      .lte("id", `${code}-ffff-ffff-ffff-ffffffffffff`)
      .limit(2);

    throwIf("archive_entry_by_code", error);
    if (!data || data.length !== 1) return null;

    const row = data[0] as { id: string; slug: string | null; content_type: ArchiveContentType | null };
    return {
      // Same derivation as resolveArchiveEntry: the type decides the section.
      section: sectionForContentType[row.content_type || "event"],
      slug: row.slug || `archive-${row.id.slice(0, 8)}`,
    };
  },
  [contentTags.archive],
  null
);
