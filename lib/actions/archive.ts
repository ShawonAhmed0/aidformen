"use server";

import type { SupabaseClient } from "@supabase/supabase-js";

import { legacyMarkdownToHtml } from "@/lib/editorial/legacy";
import { sanitizeOptionalEditorialHtml } from "@/lib/editorial/sanitize";
import {
  archiveAttachmentKinds,
  archiveContentTypes,
  archiveEventStatuses,
  archiveSlugFromTitle,
  archiveSlugWithSequence,
  isArchiveSlug,
  readArchiveItems,
  MAX_ARCHIVE_ATTACHMENTS,
  MAX_ARCHIVE_PHOTOS,
  MAX_ARCHIVE_REFERENCE_PHOTOS,
  MAX_ARCHIVE_LIST_ITEMS,
  MAX_ARCHIVE_SOURCES,
  postKinds,
  sectionForContentType,
} from "@/lib/types/archive";
import { deleteMediaByUrls } from "./media";
import {
  boolField,
  dateField,
  enumField,
  fail,
  guarded,
  hrefField,
  httpsUrlField,
  ok,
  optionalText,
  requiredText,
  requireStaff,
  FieldError,
  refreshPublicSite,
} from "./shared";
import { contentTags } from "@/lib/content/cache";

function editorialField(
  formData: FormData,
  key: string,
  maxLength: number,
  label: string,
) {
  const value = optionalText(formData, key, maxLength, label);
  if (!value) return null;

  // Existing records may still contain the previous Markdown subset. Upgrade
  // them before applying the same server-side HTML policy used for new copy.
  return sanitizeOptionalEditorialHtml(legacyMarkdownToHtml(value));
}

function slugField(title: string) {
  const slug = archiveSlugFromTitle(title);
  if (!isArchiveSlug(slug)) {
    throw new FieldError(
      "শিরোনাম থেকে একটি নিরাপদ ইউআরএল তৈরি করা যায়নি।"
    );
  }
  return slug;
}

function optionalEventStatus(formData: FormData) {
  const value = String(formData.get("event_status") ?? "");
  return (archiveEventStatuses as readonly string[]).includes(value)
    ? (value as (typeof archiveEventStatuses)[number])
    : null;
}

function secureMediaHref(formData: FormData, key: string, label: string) {
  const value = hrefField(formData, key);
  if (!value || (value.startsWith("/") && !value.startsWith("//"))) return value;
  if (value.startsWith("https://")) return value;
  throw new FieldError(`${label} অবশ্যই সাইটের path অথবা https:// লিঙ্ক হতে হবে।`);
}

function fieldsFrom(formData: FormData) {
  // Generous on purpose: a media-coverage headline is often a long lede, and
  // the slug is cut short on its own (archiveSlugFromTitle).
  const heading = requiredText(formData, "heading", "শিরোনাম", 1000);
  const headingEn = optionalText(formData, "heading_en", 1000, "ইংরেজি শিরোনাম");
  const contentType = enumField(
    formData,
    "content_type",
    archiveContentTypes,
    "event"
  );
  // Derived, not read from the form: the content type alone decides whether an
  // entry belongs to the Media Center or to Research & Case Studies.
  const section = sectionForContentType[contentType];

  return {
    // The server derives this independently instead of trusting a client URL.
    // Updates replace it with the stored slug so published links stay stable.
    slug: slugField(headingEn || heading),
    // Audio is an attachment on any post now, not a kind of post.
    kind: enumField(formData, "kind", postKinds, "article"),
    section,
    content_type: contentType,
    event_status: optionalEventStatus(formData),
    heading,
    heading_en: headingEn,
    body: editorialField(formData, "body", 120000, "বিবরণ"),
    body_en: editorialField(formData, "body_en", 120000, "ইংরেজি বিবরণ"),
    category: optionalText(formData, "category", 200, "বিভাগ"),
    category_en: optionalText(formData, "category_en", 200, "ইংরেজি বিভাগ"),
    location: optionalText(formData, "location", 500, "স্থান"),
    location_en: optionalText(formData, "location_en", 500, "ইংরেজি স্থান"),
    event_date: dateField(formData, "event_date"),
    // hrefField rather than urlField: an entry migrated from `activities` can
    // still point at a file in /public, which is a path and not a URL.
    cover_image_url: secureMediaHref(formData, "cover_image_url", "কভার ছবি"),
    video_file_url: httpsUrlField(formData, "video_file_url", "ভিডিও ফাইল"),
    notice_body: editorialField(formData, "notice_body", 80000, "ইভেন্ট নোটিশ"),
    notice_body_en: editorialField(
      formData,
      "notice_body_en",
      80000,
      "ইংরেজি ইভেন্ট নোটিশ"
    ),
    post_event_body: editorialField(
      formData,
      "post_event_body",
      80000,
      "ইভেন্ট-পরবর্তী সারসংক্ষেপ"
    ),
    post_event_body_en: editorialField(
      formData,
      "post_event_body_en",
      80000,
      "ইংরেজি ইভেন্ট-পরবর্তী সারসংক্ষেপ"
    ),
    press_release_body: editorialField(
      formData,
      "press_release_body",
      120000,
      "প্রেস রিলিজ"
    ),
    press_release_body_en: editorialField(
      formData,
      "press_release_body_en",
      120000,
      "ইংরেজি প্রেস রিলিজ"
    ),
    press_release_url: httpsUrlField(
      formData,
      "press_release_url",
      "প্রেস রিলিজ ফাইল"
    ),
    hd_photos_url: httpsUrlField(formData, "hd_photos_url", "HD ছবির ফোল্ডার"),
    raw_video_url: httpsUrlField(formData, "raw_video_url", "Raw ভিডিও ফোল্ডার"),
    ...sourcesFrom(formData),
    ...mediaListsFrom(formData),
    is_published: boolField(formData, "is_published"),
  };
}

/**
 * One ordered list of PDFs, videos or audios, sent as parallel
 * `<prefix>_url` / `<prefix>_label` / `<prefix>_label_en` fields. Empty rows
 * are dropped; every link must be https.
 */
function listFrom(formData: FormData, prefix: string, what: string) {
  const urls = formData.getAll(`${prefix}_url`).map(String);
  const labels = formData.getAll(`${prefix}_label`).map(String);
  const labelsEn = formData.getAll(`${prefix}_label_en`).map(String);
  const vertical = formData.getAll(`${prefix}_vertical`).map(String);

  const items: {
    url: string;
    label: string | null;
    label_en: string | null;
    vertical?: boolean;
  }[] = [];
  urls.forEach((raw, i) => {
    const value = raw.trim();
    if (!value) return;
    let url: string | null = null;
    try {
      const parsed = new URL(value);
      if (parsed.protocol === "https:") url = parsed.toString();
    } catch {
      /* reported below */
    }
    if (!url) {
      throw new FieldError(`${what} ${i + 1}-এর লিঙ্ক অবশ্যই https:// দিয়ে শুরু হওয়া সম্পূর্ণ লিঙ্ক হতে হবে।`);
    }
    const label = labels[i]?.trim() || null;
    const labelEn = labelsEn[i]?.trim() || null;
    if ((label?.length ?? 0) > 300 || (labelEn?.length ?? 0) > 300) {
      throw new FieldError(`${what}-এর নাম সর্বোচ্চ ৩০০ অক্ষরের হতে পারে।`);
    }
    items.push({
      url,
      label,
      label_en: labelEn,
      // Only videos send it; stored only when upright, so other lists and
      // wide videos keep their old shape.
      ...(vertical[i] === "true" ? { vertical: true } : {}),
    });
  });

  if (items.length > MAX_ARCHIVE_LIST_ITEMS) {
    throw new FieldError(`একটি পোস্টে সর্বোচ্চ ${MAX_ARCHIVE_LIST_ITEMS}টি ${what} দেওয়া যাবে।`);
  }
  return items;
}

/**
 * PDFs, videos and audios (migration 0023). video_url / audio_url are still
 * written from the first of each, so the post kind and older readers work.
 */
function mediaListsFrom(formData: FormData) {
  const pdfs = listFrom(formData, "pdf", "PDF");
  const videos = listFrom(formData, "video", "ভিডিও");
  const audios = listFrom(formData, "audio", "অডিও");
  return {
    pdfs,
    videos,
    audios,
    video_url: videos[0]?.url ?? null,
    audio_url: audios[0]?.url ?? null,
  };
}

/**
 * The outlets that carried the story, sent as parallel `source_item_name` /
 * `source_item_name_en` / `source_item_url` fields. Rows with neither a name
 * nor a link are dropped. The single-source columns get the first one, so
 * anything still reading them keeps working (migration 0022).
 */
function sourcesFrom(formData: FormData) {
  const names = formData.getAll("source_item_name").map(String);
  const namesEn = formData.getAll("source_item_name_en").map(String);
  const urls = formData.getAll("source_item_url").map(String);

  const sources: { name: string | null; name_en: string | null; url: string | null }[] = [];
  for (let i = 0; i < Math.max(names.length, urls.length); i += 1) {
    const name = names[i]?.trim() || null;
    const nameEn = namesEn[i]?.trim() || null;
    const rawUrl = urls[i]?.trim() || "";
    if (!name && !rawUrl) continue;

    if ((name?.length ?? 0) > 300 || (nameEn?.length ?? 0) > 300) {
      throw new FieldError("সংবাদমাধ্যমের নাম সর্বোচ্চ ৩০০ অক্ষরের হতে পারে।");
    }
    let url: string | null = null;
    if (rawUrl) {
      try {
        const parsed = new URL(rawUrl);
        if (parsed.protocol === "https:") url = parsed.toString();
      } catch {
        /* reported below */
      }
      if (!url) {
        throw new FieldError(
          `উৎস ${i + 1}-এর লিঙ্ক অবশ্যই https:// দিয়ে শুরু হওয়া সম্পূর্ণ লিঙ্ক হতে হবে।`
        );
      }
    }
    sources.push({ name, name_en: nameEn, url });
  }

  if (sources.length > MAX_ARCHIVE_SOURCES) {
    throw new FieldError(`একটি পোস্টে সর্বোচ্চ ${MAX_ARCHIVE_SOURCES}টি উৎস দেওয়া যাবে।`);
  }

  const first = sources[0];
  return {
    sources,
    source_name: first?.name ?? null,
    source_name_en: first?.name_en ?? null,
    source_url: first?.url ?? null,
  };
}

type PhotoInput = {
  image_url: string;
  caption: string | null;
  caption_en: string | null;
  sort_order: number;
};

type AttachmentInput = {
  kind: (typeof archiveAttachmentKinds)[number];
  label: string | null;
  label_en: string | null;
  file_url: string;
  mime_type: string | null;
  sort_order: number;
};

type PublishableArchiveFields = Pick<
  ReturnType<typeof fieldsFrom>,
  | "is_published"
  | "kind"
  | "cover_image_url"
  | "video_url"
  | "video_file_url"
  | "audio_url"
>;

function validatePublishedEntry(fields: PublishableArchiveFields, photos: PhotoInput[]) {
  if (!fields.is_published) return;

  if (fields.kind === "photo" && photos.length === 0 && !fields.cover_image_url) {
    throw new FieldError("প্রকাশিত ছবির এন্ট্রিতে অন্তত একটি ছবি বা কভার দিন।");
  }
  if (fields.kind === "video" && !fields.video_url && !fields.video_file_url) {
    throw new FieldError("প্রকাশিত ভিডিও এন্ট্রিতে ভিডিও লিঙ্ক বা ফাইল দিন।");
  }
}

/**
 * Reads the gallery, sent as parallel `photo_url` / `photo_caption` /
 * `photo_caption_en` fields already uploaded by the client.
 *
 * Each URL is re-validated here even though the client produced it: this action
 * is reachable with any payload, and these strings end up in an image `src`.
 */
function photosFrom(formData: FormData, kind: (typeof postKinds)[number]): PhotoInput[] {
  const urls = formData.getAll("photo_url").map(String);
  const captions = formData.getAll("photo_caption").map(String);
  const captionsEn = formData.getAll("photo_caption_en").map(String);

  const max = kind === "photo" ? MAX_ARCHIVE_PHOTOS : MAX_ARCHIVE_REFERENCE_PHOTOS;
  if (urls.length > max) {
    throw new FieldError(
      `এই এন্ট্রিতে সর্বোচ্চ ${max}টি ছবি দেওয়া যাবে।`
    );
  }

  return urls
    .map((raw, index) => {
      const url = raw.trim();
      if (!url) return null;

      const allowed =
        (url.startsWith("/") && !url.startsWith("//")) ||
        (() => {
          try {
            const parsed = new URL(url);
            return parsed.protocol === "https:";
          } catch {
            return false;
          }
        })();

      if (!allowed) throw new FieldError("ছবির ঠিকানা সঠিক নয়।");

      return {
        image_url: url,
        caption: captions[index]?.trim() || null,
        caption_en: captionsEn[index]?.trim() || null,
        sort_order: (index + 1) * 10,
      };
    })
    .filter((p): p is PhotoInput => p !== null);
}

function attachmentsFrom(formData: FormData): AttachmentInput[] {
  const urls = formData.getAll("attachment_url").map(String);
  const kinds = formData.getAll("attachment_kind").map(String);
  const labels = formData.getAll("attachment_label").map(String);
  const labelsEn = formData.getAll("attachment_label_en").map(String);
  const mimeTypes = formData.getAll("attachment_mime_type").map(String);

  if (urls.length > MAX_ARCHIVE_ATTACHMENTS) {
    throw new FieldError(
      `একটি এন্ট্রিতে সর্বোচ্চ ${MAX_ARCHIVE_ATTACHMENTS}টি রেফারেন্স দেওয়া যাবে।`
    );
  }

  return urls
    .map((raw, index) => {
      const fileUrl = raw.trim();
      if (!fileUrl) return null;

      let parsed: URL;
      try {
        parsed = new URL(fileUrl);
      } catch {
        throw new FieldError("রেফারেন্সের লিঙ্কটি সঠিক নয়।");
      }
      if (parsed.protocol !== "https:") {
        throw new FieldError("রেফারেন্সের লিঙ্কে https:// ব্যবহার করুন।");
      }

      const label = labels[index]?.trim() || null;
      const labelEn = labelsEn[index]?.trim() || null;
      const mimeType = mimeTypes[index]?.trim() || null;
      if ((label?.length ?? 0) > 200 || (labelEn?.length ?? 0) > 200) {
        throw new FieldError("রেফারেন্সের নাম ২০০ অক্ষরের মধ্যে রাখুন।");
      }
      if ((mimeType?.length ?? 0) > 160) {
        throw new FieldError("রেফারেন্সের ফাইল টাইপটি সঠিক নয়।");
      }

      const submittedKind = kinds[index];
      const attachmentKind = (archiveAttachmentKinds as readonly string[]).includes(
        submittedKind
      )
        ? (submittedKind as (typeof archiveAttachmentKinds)[number])
        : "external_link";

      return {
        kind: attachmentKind,
        label,
        label_en: labelEn,
        file_url: parsed.toString(),
        mime_type: mimeType,
        sort_order: (index + 1) * 10,
      };
    })
    .filter((attachment): attachment is AttachmentInput => attachment !== null);
}

async function replacePhotos(
  supabase: SupabaseClient,
  entryId: string,
  photos: PhotoInput[]
) {
  const { data: existing, error: readError } = await supabase
    .from("archive_media")
    .select("id")
    .eq("entry_id", entryId);

  if (readError) return readError.message;
  const oldIds = ((existing as { id: string }[] | null) ?? []).map((row) => row.id);

  if (photos.length === 0) {
    if (oldIds.length === 0) return null;
    const { error } = await supabase.from("archive_media").delete().in("id", oldIds);
    return error?.message ?? null;
  }

  // Insert first so a transient upload/database failure never erases the
  // gallery that readers already have. If clearing the old rows fails, remove
  // the new batch as a best-effort rollback and keep the original set intact.
  const { data: inserted, error: insertError } = await supabase
    .from("archive_media")
    .insert(photos.map((p) => ({ ...p, entry_id: entryId })))
    .select("id");

  if (insertError) return insertError.message;
  if (oldIds.length === 0) return null;

  const { error: clearError } = await supabase
    .from("archive_media")
    .delete()
    .in("id", oldIds);
  if (!clearError) return null;

  const newIds = ((inserted as { id: string }[] | null) ?? []).map((row) => row.id);
  if (newIds.length > 0) {
    await supabase.from("archive_media").delete().in("id", newIds);
  }
  return clearError.message;
}

function attachmentTableMissing(error: { code?: string; message: string }) {
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    error.message.includes("archive_attachments")
  );
}

async function replaceAttachments(
  supabase: SupabaseClient,
  entryId: string,
  attachments: AttachmentInput[]
) {
  const { data: existing, error: readError } = await supabase
    .from("archive_attachments")
    .select("id")
    .eq("entry_id", entryId);

  if (readError) {
    if (attachments.length === 0 && attachmentTableMissing(readError)) return null;
    return readError.message;
  }
  const oldIds = ((existing as { id: string }[] | null) ?? []).map((row) => row.id);

  if (attachments.length === 0) {
    if (oldIds.length === 0) return null;
    const { error } = await supabase
      .from("archive_attachments")
      .delete()
      .in("id", oldIds);
    return error?.message ?? null;
  }

  const { data: inserted, error: insertError } = await supabase
    .from("archive_attachments")
    .insert(
      attachments.map((attachment) => ({ ...attachment, entry_id: entryId }))
    )
    .select("id");
  if (insertError) return insertError.message;
  if (oldIds.length === 0) return null;

  const { error: clearError } = await supabase
    .from("archive_attachments")
    .delete()
    .in("id", oldIds);
  if (!clearError) return null;

  const newIds = ((inserted as { id: string }[] | null) ?? []).map((row) => row.id);
  if (newIds.length > 0) {
    await supabase.from("archive_attachments").delete().in("id", newIds);
  }
  return clearError.message;
}

/** Appends to the end of the list — ordering is a single sequence here. */
async function nextSortOrder(supabase: SupabaseClient) {
  const { data } = await supabase
    .from("archive_entries")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  return ((data?.sort_order as number | undefined) ?? 0) + 10;
}

export async function createArchiveEntry(formData: FormData) {
  return guarded(async () => {
    const auth = await requireStaff();
    if (!auth.ok) return fail(auth.error);

    const fields = fieldsFrom(formData);
    const photos = photosFrom(formData, fields.kind);
    const attachments = attachmentsFrom(formData);
    validatePublishedEntry(fields, photos);

    const sortOrder = await nextSortOrder(auth.supabase);
    let entryId: string | null = null;

    // The unique database index is the final authority. Retrying the insert,
    // instead of checking first, also handles two admins creating the same
    // title concurrently without producing a duplicate public URL.
    for (let sequence = 1; sequence <= 100; sequence += 1) {
      const { data, error } = await auth.supabase
        .from("archive_entries")
        .insert({
          ...fields,
          slug: archiveSlugWithSequence(fields.slug, sequence),
          sort_order: sortOrder,
        })
        .select("id")
        .single();

      if (!error) {
        entryId = data.id as string;
        break;
      }
      if (error.code !== "23505") return fail(error.message);
    }

    if (!entryId) {
      return fail("একই শিরোনামের অনেক রেকর্ড আছে। শিরোনামটি একটু আলাদা করে আবার চেষ্টা করুন।");
    }

    const photoError = await replacePhotos(auth.supabase, entryId, photos);
    if (photoError) {
      await auth.supabase.from("archive_entries").delete().eq("id", entryId);
      return fail(photoError);
    }

    const attachmentError = await replaceAttachments(
      auth.supabase,
      entryId,
      attachments
    );
    if (attachmentError) {
      await auth.supabase.from("archive_entries").delete().eq("id", entryId);
      return fail(attachmentError);
    }

    refreshPublicSite(contentTags.archive, contentTags.media);
    return ok();
  });
}

export async function updateArchiveEntry(formData: FormData) {
  return guarded(async () => {
    const auth = await requireStaff();
    if (!auth.ok) return fail(auth.error);

    const id = requiredText(formData, "id", "আইডি", 64);
    const submitted = fieldsFrom(formData);
    const photos = photosFrom(formData, submitted.kind);
    const attachments = attachmentsFrom(formData);

    const { data: existing, error: existingError } = await auth.supabase
      .from("archive_entries")
      .select("slug, cover_image_url, video_file_url, audio_url, press_release_url, pdfs, audios")
      .eq("id", id)
      .maybeSingle();

    if (existingError || !existing) {
      return fail(existingError?.message ?? "এন্ট্রিটি পাওয়া যায়নি।");
    }

    const next = { ...submitted, slug: existing.slug as string };
    validatePublishedEntry(next, photos);

    const [{ data: existingPhotos }, { data: existingAttachments }] =
      await Promise.all([
        auth.supabase
          .from("archive_media")
          .select("image_url")
          .eq("entry_id", id),
        auth.supabase
          .from("archive_attachments")
          .select("file_url")
          .eq("entry_id", id),
      ]);

    const { error } = await auth.supabase
      .from("archive_entries")
      .update(next)
      .eq("id", id);

    if (error) {
      return fail(
        error.code === "23505"
          ? "এই ইউআরএল স্লাগটি ইতিমধ্যে ব্যবহার হয়েছে। অন্য একটি দিন।"
          : error.message
      );
    }

    const photoError = await replacePhotos(auth.supabase, id, photos);
    if (photoError) return fail(photoError);

    const attachmentError = await replaceAttachments(
      auth.supabase,
      id,
      attachments
    );
    if (attachmentError) return fail(attachmentError);

    // Storage cleanup last, and only for files this entry no longer refers to.
    // A failed cleanup leaves an orphaned object, which is far cheaper than
    // deleting a file the saved row still points at.
    const keptPhotos = new Set(photos.map((p) => p.image_url));
    const droppedPhotos = ((existingPhotos as { image_url: string }[] | null) ?? [])
      .map((p) => p.image_url)
      .filter((url) => !keptPhotos.has(url));
    const keptAttachments = new Set(attachments.map((attachment) => attachment.file_url));
    const droppedAttachments = (
      (existingAttachments as { file_url: string }[] | null) ?? []
    )
      .map((attachment) => attachment.file_url)
      .filter((url) => !keptAttachments.has(url));

    // PDFs and audios are lists now: a file is dropped only when it is in
    // neither new list. Comparing audio_url alone would delete a recording
    // that had merely moved down the list.
    const keptFiles = new Set([...next.pdfs, ...next.audios].map((item) => item.url));
    const droppedFiles = [
      ...readArchiveItems(existing?.pdfs),
      ...readArchiveItems(existing?.audios, existing?.audio_url as string | null),
    ]
      .map((item) => item.url)
      .filter((url) => !keptFiles.has(url));

    await deleteMediaByUrls([
      ...droppedPhotos,
      ...droppedAttachments,
      ...droppedFiles,
      existing?.cover_image_url !== next.cover_image_url
        ? (existing?.cover_image_url as string | undefined)
        : null,
      existing?.video_file_url !== next.video_file_url
        ? (existing?.video_file_url as string | undefined)
        : null,
      existing?.press_release_url !== next.press_release_url
        ? (existing?.press_release_url as string | undefined)
        : null,
    ]);

    refreshPublicSite(contentTags.archive, contentTags.media);
    return ok();
  });
}

export async function deleteArchiveEntry(formData: FormData) {
  return guarded(async () => {
    const auth = await requireStaff();
    if (!auth.ok) return fail(auth.error);

    const id = requiredText(formData, "id", "আইডি", 64);

    // Read the media before the row goes: archive_media cascades away with the
    // entry, and after that there is nothing left to tell us what to clean up.
    const { data: entry } = await auth.supabase
      .from("archive_entries")
      .select("cover_image_url, video_file_url, audio_url, press_release_url, pdfs, audios")
      .eq("id", id)
      .maybeSingle();

    const [{ data: photos }, { data: attachments }] = await Promise.all([
      auth.supabase
        .from("archive_media")
        .select("image_url")
        .eq("entry_id", id),
      auth.supabase
        .from("archive_attachments")
        .select("file_url")
        .eq("entry_id", id),
    ]);

    const { error } = await auth.supabase.from("archive_entries").delete().eq("id", id);
    if (error) return fail(error.message);

    await deleteMediaByUrls([
      ...((photos as { image_url: string }[] | null) ?? []).map((p) => p.image_url),
      ...((attachments as { file_url: string }[] | null) ?? []).map(
        (attachment) => attachment.file_url
      ),
      ...readArchiveItems(entry?.pdfs).map((item) => item.url),
      ...readArchiveItems(entry?.audios, entry?.audio_url as string | null).map((item) => item.url),
      entry?.cover_image_url as string | undefined,
      entry?.video_file_url as string | undefined,
      entry?.press_release_url as string | undefined,
    ]);

    refreshPublicSite(contentTags.archive, contentTags.media);
    return ok();
  });
}

/** Quick publish/unpublish from the list without opening the editor. */
export async function toggleArchivePublished(formData: FormData) {
  return guarded(async () => {
    const auth = await requireStaff();
    if (!auth.ok) return fail(auth.error);

    const id = requiredText(formData, "id", "আইডি", 64);
    const isPublished = boolField(formData, "is_published");

    if (isPublished) {
      const [{ data: entry, error: entryError }, { data: photoRows, error: photoError }] =
        await Promise.all([
          auth.supabase
            .from("archive_entries")
            .select(
              "kind, cover_image_url, video_url, video_file_url, audio_url"
            )
            .eq("id", id)
            .maybeSingle(),
          auth.supabase
            .from("archive_media")
            .select("image_url, caption, caption_en, sort_order")
            .eq("entry_id", id),
        ]);

      if (entryError || !entry) return fail(entryError?.message ?? "এন্ট্রিটি পাওয়া যায়নি।");
      if (photoError) return fail(photoError.message);

      validatePublishedEntry(
        { ...entry, is_published: true } as PublishableArchiveFields,
        ((photoRows as Omit<PhotoInput, "entry_id">[] | null) ?? []).map((photo) => ({
          ...photo,
        }))
      );
    }

    const { error } = await auth.supabase
      .from("archive_entries")
      .update({ is_published: isPublished })
      .eq("id", id);

    if (error) return fail(error.message);

    refreshPublicSite(contentTags.archive, contentTags.media);
    return ok();
  });
}

/**
 * Pins a post to the top of its section's public page, or unpins it. One pin
 * per section: pinning a post unpins the rest of its section. A draft can be
 * pinned; it shows only once it is published.
 */
export async function setArchivePinned(formData: FormData) {
  return guarded(async () => {
    const auth = await requireStaff();
    if (!auth.ok) return fail(auth.error);

    const id = requiredText(formData, "id", "আইডি", 64);
    const pinned = boolField(formData, "pinned");

    if (pinned) {
      const { data: entry, error: entryError } = await auth.supabase
        .from("archive_entries")
        .select("content_type")
        .eq("id", id)
        .maybeSingle();
      if (entryError || !entry) return fail(entryError?.message ?? "এন্ট্রিটি পাওয়া যায়নি।");

      // The section comes from the content type, never the stored column.
      const section =
        sectionForContentType[(entry.content_type ?? "event") as keyof typeof sectionForContentType];
      const sameSection = archiveContentTypes.filter(
        (type) => sectionForContentType[type] === section
      );

      const { error: unpinError } = await auth.supabase
        .from("archive_entries")
        .update({ pinned_at: null })
        .in("content_type", sameSection)
        .not("pinned_at", "is", null)
        .neq("id", id);
      if (unpinError) return fail(unpinError.message);
    }

    const { error } = await auth.supabase
      .from("archive_entries")
      .update({ pinned_at: pinned ? new Date().toISOString() : null })
      .eq("id", id);
    if (error) return fail(error.message);

    refreshPublicSite(contentTags.archive);
    return ok();
  });
}
