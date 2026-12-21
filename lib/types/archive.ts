import { toEmbedUrl } from "@/lib/embed";
import { formatDate, pick, type Locale } from "@/lib/i18n/config";

/**
 * Row shapes for supabase/migrations/0010_archive.sql.
 *
 * An archive entry can be an article, photo collection, video or audio item.
 * Every kind shares the same editorial metadata and can carry supporting
 * photos/references; its primary media fields differ by presentation kind.
 */

export const archiveKinds = ["article", "photo", "video", "audio"] as const;
export type ArchiveKind = (typeof archiveKinds)[number];

/**
 * The presentations an editor chooses from. Audio is no longer one of them:
 * any post — article, photo or video — can carry a recording (`audio_url`)
 * instead. "audio" stays in `archiveKinds` only because stored rows and the
 * CHECK constraint still use it; such rows are shown as articles.
 */
export const postKinds = ["article", "photo", "video"] as const satisfies readonly ArchiveKind[];
export type PostKind = (typeof postKinds)[number];

/** The presentation a stored row is shown with. */
export function postKind(kind: ArchiveKind): PostKind {
  return kind === "audio" ? "article" : kind;
}

/**
 * The two public sections, as stored in `archive_entries.section`. The stored
 * ids predate the current names: `press_media` is the Media Center (/news) and
 * `news_archive` is Research & Case Studies (/research).
 */
export const archiveSections = ["press_media", "news_archive"] as const;
export type ArchiveSection = (typeof archiveSections)[number];

export const archiveContentTypes = [
  "event",
  "press_release",
  "media_coverage",
  "mens_rights_news",
  "case_study",
  "report",
] as const;
export type ArchiveContentType = (typeof archiveContentTypes)[number];

/**
 * The section is decided by the content type, never chosen separately. Rows
 * saved under the old pairing (coverage and news under the documentation
 * section) are read through this, so they land in the right place before
 * migration 0017 realigns the stored column.
 */
export const sectionForContentType: Record<ArchiveContentType, ArchiveSection> = {
  event: "press_media",
  mens_rights_news: "press_media",
  press_release: "press_media",
  media_coverage: "press_media",
  case_study: "news_archive",
  report: "news_archive",
};

/** The filter tabs inside a section; one tab can cover several content types. */
export const archiveSubsections = {
  news_events: ["event", "mens_rights_news"],
  press_release: ["press_release"],
  media_coverage: ["media_coverage"],
  case_study: ["case_study"],
  report: ["report"],
} as const satisfies Record<string, readonly ArchiveContentType[]>;
export type ArchiveSubsection = keyof typeof archiveSubsections;

export const subsectionsBySection: Record<
  ArchiveSection,
  readonly ArchiveSubsection[]
> = {
  press_media: ["news_events", "press_release", "media_coverage"],
  news_archive: ["case_study", "report"],
};

/** The tab a content type is listed under. */
export function subsectionForContentType(type: ArchiveContentType): ArchiveSubsection {
  const all = Object.keys(archiveSubsections) as ArchiveSubsection[];
  return (
    all.find((key) =>
      (archiveSubsections[key] as readonly ArchiveContentType[]).includes(type)
    ) ?? "news_events"
  );
}

export function isArchiveSubsection(value: unknown): value is ArchiveSubsection {
  return typeof value === "string" && Object.hasOwn(archiveSubsections, value);
}

/** Public path segment for a section: /news or /research. */
export function archiveSectionPath(section: ArchiveSection): "news" | "research" {
  return section === "news_archive" ? "research" : "news";
}

/**
 * The languages a post can be read in. English falls back to Bengali, so an
 * untitled or untranslated post is Bengali only: search engines are sent to
 * the Bengali address instead of indexing Bengali text as English.
 */
export function archiveLanguages(entry: {
  heading_en: string | null;
  body: string | null;
  body_en: string | null;
}): readonly Locale[] {
  const blank = (value: string | null) => !value?.replace(/<[^>]*>/g, "").trim();
  return blank(entry.heading_en) || (!blank(entry.body) && blank(entry.body_en)) ? ["bn"] : ["bn", "en"];
}

export function archiveEntryHref(
  locale: Locale,
  item: { section: ArchiveSection; slug: string }
): string {
  return `/${locale}/${archiveSectionPath(item.section)}/${item.slug}`;
}

/**
 * The foundation's topic list for posts, in the client's order. Stored as
 * display text in category / category_en, which the public cards and the
 * category filter already read, so a post saved before the list keeps its
 * own category until an editor picks another.
 */
export const archiveCategories = [
  { id: "boys-rights", bn: "পুরুষ শিশুর অধিকার ও বৈষম্য", en: "Boys' rights and discrimination" },
  { id: "abduction-rape", bn: "অপহরণ মামলা ও ধর্ষণ", en: "Abduction cases and rape" },
  { id: "marriage-promise-rape", bn: "বিয়ের প্রলোভনে ধর্ষণ", en: "Rape on a promise of marriage" },
  { id: "kabin-dower", bn: "কাবিন বাণিজ্য ও দেনমোহর", en: "Kabin trade and dower" },
  { id: "dowry", bn: "যৌতুক মামলা", en: "Dowry cases" },
  { id: "violence-against-women-cases", bn: "নারী নির্যাতন মামলা", en: "Violence against women cases" },
  { id: "extramarital-affairs", bn: "পরকীয়া", en: "Extramarital affairs" },
  { id: "domestic-violence-law", bn: "পারিবারিক সহিংসতা আইন", en: "Domestic violence law" },
  { id: "killing-of-men", bn: "পুরুষ হত্যা", en: "Killing of men" },
  { id: "genital-mutilation", bn: "লিঙ্গকর্তন", en: "Genital mutilation" },
  { id: "child-custody", bn: "সন্তানের কাস্টডি ও পারিবারিক কলহ", en: "Child custody and family disputes" },
  { id: "blackmail-honey-trap", bn: "ব্ল্যাকমেইলিং ও হানি ট্র্যাপ", en: "Blackmail and honey traps" },
  { id: "psychological-abuse", bn: "মানসিক নির্যাতন", en: "Psychological abuse" },
  { id: "legal-harassment", bn: "আইনি হয়রানি ও অন্যান্য", en: "Legal harassment and other" },
  { id: "workplace-discrimination", bn: "কর্মক্ষেত্রে সুযোগ ও দায়িত্বের বৈষম্য", en: "Unequal opportunities and duties at work" },
  { id: "media-portrayal", bn: "মিডিয়ায় নেতিবাচক উপস্থাপন ও পাবলিক পারসেপশন", en: "Negative media portrayal and public perception" },
] as const;

export type ArchiveTopicId = (typeof archiveCategories)[number]["id"];

/**
 * Which of the fixed topics a post's stored category is, by either language
 * (an older post may have only the Bengali); null for a category saved
 * before the list, which the public topic bar then shows under its own name.
 */
export function archiveTopicId(
  category: string | null | undefined,
  categoryEn: string | null | undefined
): ArchiveTopicId | null {
  const bn = category?.trim();
  const en = categoryEn?.trim();
  if (!bn && !en) return null;
  return archiveCategories.find((topic) => topic.bn === bn || (en && topic.en === en))?.id ?? null;
}

export const archiveEventStatuses = ["upcoming", "completed"] as const;
export type ArchiveEventStatus = (typeof archiveEventStatuses)[number];

export const archiveAttachmentKinds = ["document", "external_link"] as const;
export type ArchiveAttachmentKind = (typeof archiveAttachmentKinds)[number];

export const ARCHIVE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * A post's short share link, /bn/p/a3eb30ed: the first block of its uuid.
 * The full address runs to 130 characters, which reads badly once pasted
 * into WhatsApp or Facebook; the short one redirects to it.
 */
export const ARCHIVE_SHORT_CODE_PATTERN = /^[0-9a-f]{8}$/;

export function archiveShortPath(locale: Locale, id: string): string {
  return `/${locale}/p/${id.slice(0, 8).toLowerCase()}`;
}

export function isArchiveSlug(value: string): boolean {
  return value.length <= 120 && ARCHIVE_SLUG_PATTERN.test(value);
}

const bengaliDigits = "০১২৩৪৫৬৭৮৯";
const bengaliIndependentVowels: Record<string, string> = {
  "অ": "a",
  "আ": "a",
  "ই": "i",
  "ঈ": "i",
  "উ": "u",
  "ঊ": "u",
  "ঋ": "ri",
  "এ": "e",
  "ঐ": "oi",
  "ও": "o",
  "ঔ": "ou",
};
const bengaliVowelSigns: Record<string, string> = {
  "া": "a",
  "ি": "i",
  "ী": "i",
  "ু": "u",
  "ূ": "u",
  "ৃ": "ri",
  "ে": "e",
  "ৈ": "oi",
  "ো": "o",
  "ৌ": "ou",
};
const bengaliConsonants: Record<string, string> = {
  "ক": "k",
  "খ": "kh",
  "গ": "g",
  "ঘ": "gh",
  "ঙ": "ng",
  "চ": "ch",
  "ছ": "chh",
  "জ": "j",
  "ঝ": "jh",
  "ঞ": "n",
  "ট": "t",
  "ঠ": "th",
  "ড": "d",
  "ঢ": "dh",
  "ণ": "n",
  "ত": "t",
  "থ": "th",
  "দ": "d",
  "ধ": "dh",
  "ন": "n",
  "প": "p",
  "ফ": "ph",
  "ব": "b",
  "ভ": "bh",
  "ম": "m",
  "য": "y",
  "র": "r",
  "ল": "l",
  "শ": "sh",
  "ষ": "sh",
  "স": "s",
  "হ": "h",
  "ৎ": "t",
};

/**
 * Generates an ASCII route segment from either an English or Bengali title.
 *
 * Bengali is transliterated rather than discarded so an administrator can
 * create a useful URL without also entering the optional English title.
 * Collision suffixes are added by the create action, where the authoritative
 * list of existing slugs is available.
 */
export function archiveSlugFromTitle(title: string): string {
  const chars = Array.from(
    title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  );
  let transliterated = "";

  for (let index = 0; index < chars.length; index += 1) {
    const char = chars[index];
    const digit = bengaliDigits.indexOf(char);

    if (/[A-Za-z0-9]/.test(char)) {
      transliterated += char;
      continue;
    }
    if (digit >= 0) {
      transliterated += String(digit);
      continue;
    }
    if (char === "&") {
      transliterated += " and ";
      continue;
    }
    if (char === "'" || char === "’") continue;

    const independentVowel = bengaliIndependentVowels[char];
    if (independentVowel) {
      transliterated += independentVowel;
      continue;
    }

    let consonant = bengaliConsonants[char];
    let nextIndex = index + 1;
    if (
      (char === "ড" || char === "ঢ" || char === "য") &&
      chars[nextIndex] === "়"
    ) {
      consonant = char === "ড" ? "r" : char === "ঢ" ? "rh" : "y";
      index += 1;
      nextIndex += 1;
    }
    if (consonant) {
      const next = chars[nextIndex];
      transliterated += consonant;
      if (!bengaliVowelSigns[next] && next !== "্") transliterated += "a";
      continue;
    }

    const vowelSign = bengaliVowelSigns[char];
    if (vowelSign) {
      transliterated += vowelSign;
      continue;
    }
    if (char === "ং") {
      transliterated += "ng";
      continue;
    }
    if (char === "ঃ") {
      transliterated += "h";
      continue;
    }
    if (char === "ঁ") {
      transliterated += "n";
      continue;
    }
    if (char === "্" || char === "়") continue;

    transliterated += " ";
  }

  const slug = transliterated
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");

  return cutSlug(slug) || "news-item";
}

/**
 * Six to eight words is enough to name a post in its address. Cut at a word
 * boundary so the link never ends mid-word. Only new posts get the shorter
 * cut: a saved post keeps its stored slug, so links already shared still work.
 */
const SLUG_MAX_LENGTH = 50;

function cutSlug(slug: string): string {
  if (slug.length <= SLUG_MAX_LENGTH) return slug;
  const head = slug.slice(0, SLUG_MAX_LENGTH + 1);
  const lastBreak = head.lastIndexOf("-");
  // One very long "word" (a pasted URL, say) is cut where it stands.
  const cut = lastBreak >= 20 ? head.slice(0, lastBreak) : slug.slice(0, SLUG_MAX_LENGTH);
  return cut.replace(/-+$/g, "");
}

/** Adds the deterministic suffix used when another record already owns a slug. */
export function archiveSlugWithSequence(base: string, sequence: number): string {
  if (sequence <= 1) return base;

  const suffix = `-${sequence}`;
  const prefix = base.slice(0, 120 - suffix.length).replace(/-+$/g, "");
  return `${prefix}${suffix}`;
}

/**
 * Gallery ceiling, shared by the editor and the action that stores it. A gallery
 * this long is already unusable to scroll; the cap is there so one entry cannot
 * grow into a payload that trips the action's own limits.
 */
export const MAX_ARCHIVE_PHOTOS = 40;
/** Supporting evidence on an article/case is intentionally concise. */
export const MAX_ARCHIVE_REFERENCE_PHOTOS = 5;
export const MAX_ARCHIVE_ATTACHMENTS = 12;

export type ArchivePhoto = {
  id: string;
  entry_id: string;
  image_url: string;
  caption: string | null;
  caption_en: string | null;
  sort_order: number;
};

export type ArchiveAttachment = {
  id: string;
  entry_id: string;
  kind: ArchiveAttachmentKind;
  label: string | null;
  label_en: string | null;
  file_url: string;
  mime_type: string | null;
  sort_order: number;
};

export type ArchiveEntry = {
  id: string;
  slug: string;
  kind: ArchiveKind;
  section: ArchiveSection;
  content_type: ArchiveContentType;
  event_status: ArchiveEventStatus | null;
  heading: string;
  heading_en: string | null;
  body: string | null;
  body_en: string | null;
  category: string | null;
  category_en: string | null;
  location: string | null;
  location_en: string | null;
  event_date: string | null;
  cover_image_url: string | null;
  /** External watch page — only embedded if `toEmbedUrl` recognises the host. */
  video_url: string | null;
  /** Uploaded file in our own storage bucket, played in a <video> tag. */
  video_file_url: string | null;
  notice_body: string | null;
  notice_body_en: string | null;
  post_event_body: string | null;
  post_event_body_en: string | null;
  press_release_body: string | null;
  press_release_body_en: string | null;
  press_release_url: string | null;
  hd_photos_url: string | null;
  raw_video_url: string | null;
  audio_url: string | null;
  source_name: string | null;
  source_name_en: string | null;
  source_url: string | null;
  /**
   * Every outlet that carried the story, in order (migration 0022). The
   * single-source columns above mirror the first one.
   */
  sources: ArchiveSource[];
  /** Ordered lists (migration 0023); video_url / audio_url mirror the first. */
  pdfs: ArchiveListItem[];
  videos: ArchiveListItem[];
  audios: ArchiveListItem[];
  sort_order: number;
  is_published: boolean;
  /** Set while the post is pinned to the top of its section (migration 0032). */
  pinned_at?: string | null;
  /** Upload time — orders posts that share a date, or have none. */
  created_at: string;
  /** Empty for a video entry. Ordered by sort_order. */
  photos: ArchivePhoto[];
  /** Ordered downloads and external references shown only on the detail page. */
  attachments: ArchiveAttachment[];
};

/**
 * Year an entry is filed under, as a string so it can go straight into a filter
 * chip. Entries with no date are excluded from the year filter rather than
 * bucketed under a guess.
 */
export function archiveYear(entry: ArchiveEntry): string | null {
  return entry.event_date ? entry.event_date.slice(0, 4) : null;
}

/**
 * The image a card should show. A photo entry with no explicit cover falls back
 * to its first gallery image, so uploading a gallery is enough.
 */
export function archiveCover(entry: ArchiveEntry): string | null {
  return safeMediaUrl(entry.cover_image_url ?? entry.photos[0]?.image_url);
}

/** Whether a video entry has anything to play at all. */
export function hasPlayableVideo(entry: ArchiveEntry): boolean {
  return Boolean(entry.video_file_url || entry.video_url);
}

/**
 * One entry with the locale already applied — plain display strings, ready for
 * a client component.
 *
 * The filter UI has to run in the browser, and handing it raw bilingual rows
 * would mean shipping `pick`, both languages of every field and the embed
 * allowlist to the client for no gain.
 */
export type ArchiveItem = {
  id: string;
  slug: string;
  kind: PostKind;
  section: ArchiveSection;
  contentType: ArchiveContentType;
  eventStatus: ArchiveEventStatus | null;
  heading: string;
  body: string;
  category: string;
  /** The fixed topic the category is, for the public topic bar. */
  topic: ArchiveTopicId | null;
  /** When the post was pinned to the top of its section; null if it isn't. */
  pinnedAt: string | null;
  location: string;
  /** Formatted for display; null when the entry has no date. */
  date: string | null;
  dateIso: string | null;
  /** Raw year, used by the year filter. */
  year: string | null;
  cover: string | null;
  /** Set only when the external link is one we are willing to frame. */
  embedUrl: string | null;
  /** The original watch page, offered as a link out. */
  externalUrl: string | null;
  fileUrl: string | null;
  noticeBody: string;
  postEventBody: string;
  pressReleaseBody: string;
  pressReleaseUrl: string | null;
  hdPhotosUrl: string | null;
  rawVideoUrl: string | null;
  audioUrl: string | null;
  sourceName: string;
  sourceUrl: string | null;
  /** Outlets with a name, a safe link, or both, in the editor's order. */
  sources: { name: string; url: string | null }[];
  pdfs: { url: string; label: string }[];
  /** `embedUrl` is null when the host can't be framed: offered as a link. */
  videos: { url: string; embedUrl: string | null; vertical: boolean; label: string }[];
  audios: { url: string; label: string }[];
  photoCount: number;
  photos: { id: string; url: string; caption: string }[];
  attachments: {
    id: string;
    kind: ArchiveAttachmentKind;
    label: string;
    url: string;
    mimeType: string | null;
  }[];
};

/** The intentionally small shape sent to interactive listing grids. */
export type ArchiveListingItem = Pick<
  ArchiveItem,
  | "id"
  | "slug"
  | "kind"
  | "section"
  | "contentType"
  | "heading"
  | "body"
  | "category"
  | "topic"
  | "pinnedAt"
  | "location"
  | "date"
  | "dateIso"
  | "year"
  | "cover"
  | "photoCount"
>;

export function toArchiveListingItem(item: ArchiveItem): ArchiveListingItem {
  return {
    id: item.id,
    slug: item.slug,
    kind: item.kind,
    section: item.section,
    contentType: item.contentType,
    heading: item.heading,
    body: item.body,
    category: item.category,
    topic: item.topic,
    pinnedAt: item.pinnedAt,
    location: item.location,
    date: item.date,
    dateIso: item.dateIso,
    year: item.year,
    cover: item.cover,
    photoCount: item.photoCount,
  };
}

/**
 * Orders the public News & Media timeline by its editorial date, newest first.
 *
 * Undated records belong at the end. Equal dates intentionally retain the
 * server-provided order so an administrator can still make a deterministic
 * choice between entries published on the same day.
 */
export function sortArchiveItemsNewestFirst<T extends Pick<ArchiveItem, "dateIso">>(
  items: readonly T[]
): T[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const aDate = a.item.dateIso ?? "";
      const bDate = b.item.dateIso ?? "";
      const byDate = bDate.localeCompare(aDate);
      return byDate || a.index - b.index;
    })
    .map(({ item }) => item);
}

/** External editorial links are HTTPS-only to prevent mixed-content warnings. */
/** One PDF, video or audio of a post: where it is, and what to call it. */
export type ArchiveListItem = {
  url: string;
  label: string | null;
  label_en: string | null;
  /** Videos only: filmed upright (most reels), framed 9:16. Absent = wide. */
  vertical?: boolean;
};

/** Most items one list can hold; matches the 0023 check constraints. */
export const MAX_ARCHIVE_LIST_ITEMS = 20;

/**
 * A stored PDF / video / audio list, made safe to read. Posts saved before
 * 0023 have only the single video_url / audio_url, which becomes a one-item
 * list.
 */
export function readArchiveItems(raw: unknown, legacyUrl?: string | null): ArchiveListItem[] {
  const text = (value: unknown) =>
    typeof value === "string" && value.trim() ? value.trim() : null;
  const list = Array.isArray(raw)
    ? raw
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
        .map((item) => ({
          url: text(item.url) ?? "",
          label: text(item.label),
          label_en: text(item.label_en),
          ...(item.vertical === true ? { vertical: true } : {}),
        }))
        .filter((item) => item.url)
        .slice(0, MAX_ARCHIVE_LIST_ITEMS)
    : [];
  if (list.length) return list;
  const legacy = text(legacyUrl);
  return legacy ? [{ url: legacy, label: null, label_en: null }] : [];
}

function resolveItems(locale: Locale, items: ArchiveListItem[] | undefined) {
  // `?? []`: a row cached before a list existed must not take a page down.
  return (items ?? [])
    .map((item) => ({ url: safeHttpsUrl(item.url), label: pick(locale, item.label ?? "", item.label_en) }))
    .filter((item): item is { url: string; label: string } => Boolean(item.url));
}

export type ArchiveSource = {
  name: string | null;
  name_en: string | null;
  url: string | null;
};

/** Most sources one post can list; matches the 0022 check constraint. */
export const MAX_ARCHIVE_SOURCES = 20;

/**
 * The stored source list, made safe to read: anything that is not a list of
 * objects with string fields is dropped. Posts saved before 0022 have only
 * the single-source columns, which become a one-item list.
 */
export function readArchiveSources(
  raw: unknown,
  legacy: { source_name: string | null; source_name_en: string | null; source_url: string | null }
): ArchiveSource[] {
  const text = (value: unknown) =>
    typeof value === "string" && value.trim() ? value.trim() : null;
  const list = Array.isArray(raw)
    ? raw
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
        .map((item) => ({ name: text(item.name), name_en: text(item.name_en), url: text(item.url) }))
        .filter((item) => item.name || item.url)
        .slice(0, MAX_ARCHIVE_SOURCES)
    : [];
  if (list.length) return list;
  return legacy.source_name || legacy.source_url
    ? [{ name: legacy.source_name, name_en: legacy.source_name_en, url: legacy.source_url }]
    : [];
}

export function safeHttpsUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

/** Public media may be an app-local path or a secure absolute URL. */
export function safeMediaUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  return safeHttpsUrl(value);
}

export function resolveArchiveEntry(
  locale: Locale,
  entry: ArchiveEntry
): ArchiveItem {
  return {
    id: entry.id,
    slug: entry.slug || `archive-${entry.id.slice(0, 8)}`,
    kind: postKind(entry.kind),
    section: sectionForContentType[entry.content_type || "event"],
    contentType: entry.content_type || "event",
    eventStatus: entry.event_status || null,
    heading: pick(locale, entry.heading, entry.heading_en),
    body: pick(locale, entry.body, entry.body_en),
    category: pick(locale, entry.category, entry.category_en),
    topic: archiveTopicId(entry.category, entry.category_en),
    pinnedAt: entry.pinned_at ?? null,
    location: pick(locale, entry.location, entry.location_en),
    date: formatDate(locale, entry.event_date),
    dateIso: entry.event_date,
    year: archiveYear(entry),
    cover: archiveCover(entry),
    embedUrl: safeHttpsUrl(entry.video_url)
      ? toEmbedUrl(safeHttpsUrl(entry.video_url)!)
      : null,
    externalUrl: safeHttpsUrl(entry.video_url),
    fileUrl: safeHttpsUrl(entry.video_file_url),
    noticeBody: pick(locale, entry.notice_body, entry.notice_body_en),
    postEventBody: pick(locale, entry.post_event_body, entry.post_event_body_en),
    pressReleaseBody: pick(
      locale,
      entry.press_release_body,
      entry.press_release_body_en
    ),
    pressReleaseUrl: safeHttpsUrl(entry.press_release_url),
    hdPhotosUrl: safeHttpsUrl(entry.hd_photos_url),
    rawVideoUrl: safeHttpsUrl(entry.raw_video_url),
    audioUrl: safeHttpsUrl(entry.audio_url),
    sourceName: pick(locale, entry.source_name, entry.source_name_en),
    sourceUrl: safeHttpsUrl(entry.source_url),
    sources: (entry.sources ?? [])
      .map((source) => ({
        name: pick(locale, source.name ?? "", source.name_en),
        url: safeHttpsUrl(source.url),
      }))
      .filter((source) => source.name || source.url),
    pdfs: resolveItems(locale, entry.pdfs),
    // Not through resolveItems, which drops the upright flag.
    videos: (entry.videos ?? []).flatMap((video) => {
      const url = safeHttpsUrl(video.url);
      return url
        ? [
            {
              url,
              label: pick(locale, video.label ?? "", video.label_en),
              embedUrl: toEmbedUrl(url),
              vertical: video.vertical === true,
            },
          ]
        : [];
    }),
    audios: resolveItems(locale, entry.audios),
    photoCount: entry.photos.length,
    photos: entry.photos.flatMap((photo) => {
      const url = safeMediaUrl(photo.image_url);
      return url
        ? [
            {
              id: photo.id,
              url,
              caption: pick(locale, photo.caption, photo.caption_en),
            },
          ]
        : [];
    }),
    attachments: entry.attachments.flatMap((attachment) => {
      const url = safeHttpsUrl(attachment.file_url);
      return url
        ? [
            {
              id: attachment.id,
              kind: attachment.kind,
              label:
                pick(locale, attachment.label, attachment.label_en) ||
                (locale === "en" ? "Reference" : "রেফারেন্স"),
              url,
              mimeType: attachment.mime_type,
            },
          ]
        : [];
    }),
  };
}
