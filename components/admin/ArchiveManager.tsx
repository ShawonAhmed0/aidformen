"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
    ArrowLeft,
    BookOpen,
    CalendarDays,
    ChevronDown,
    Eye,
    EyeOff,
    ImageOff,
    Loader2,
    Music2,
    Newspaper,
    Pencil,
    Pin,
    PinOff,
    Plus,
    Search,
    Sparkles,
    Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
    createArchiveEntry,
    deleteArchiveEntry,
    setArchivePinned,
    toggleArchivePublished,
    updateArchiveEntry,
} from "@/lib/actions/archive";
import { translateToEnglish } from "@/lib/actions/translate";
import type { AdminLocale } from "@/lib/i18n/admin";
import {
    archiveCover,
    archiveSlugFromTitle,
    isArchiveSlug,
    MAX_ARCHIVE_ATTACHMENTS,
    MAX_ARCHIVE_PHOTOS,
    MAX_ARCHIVE_REFERENCE_PHOTOS,
    MAX_ARCHIVE_SOURCES,
    archiveCategories,
    archiveSections,
    sectionForContentType,
    subsectionForContentType,
    subsectionsBySection,
    type ArchiveContentType,
    type ArchiveEntry,
    type ArchiveSection,
    type ArchiveSubsection,
    type PostKind,
} from "@/lib/types/archive";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAdminLocale } from "./AdminLocale";
import { BilingualField } from "./BilingualField";
import { EditorialTextField } from "./EditorialTextField";
import { MediaField } from "./MediaField";
import { DocumentPicker } from "./DocumentPicker";
import { ArchiveGalleryEditor, type GalleryPhoto } from "./ArchiveGalleryEditor";
import { ArchiveListEditor, toListDraft, type ListItemDraft } from "./ArchiveListEditors";
import {
    ArchiveAttachmentsEditor,
    type AttachmentDraft,
} from "./ArchiveAttachmentsEditor";
import { cn } from "@/lib/utils";

const copy = {
    bn: {
        sections: {
            press_media: "মিডিয়া সেন্টার",
            news_archive: "গবেষণা ও কেস স্টাডি",
        },
        sectionHints: {
            press_media: "খবর ও ইভেন্ট, প্রেস রিলিজ, মিডিয়া কভারেজ",
            news_archive: "কেস স্টাডি, পরিসংখ্যান ও গবেষণা প্রতিবেদন",
        },
        sectionLabel: "কোথায় প্রকাশ হবে?",
        sectionHelp: "পোস্টটি সাইটের কোন পাতায় দেখাবে। পরে বদলালেও পোস্টের সব তথ্য থেকে যাবে।",
        sectionFilter: "বিভাগ",
        statusFilter: "অবস্থা",
        allSections: "সব বিভাগ",
        types: {
            news_events: "নিউজ ও ইভেন্ট",
            press_release: "প্রেস রিলিজ",
            media_coverage: "মিডিয়া কভারেজ",
            case_study: "কেস স্টাডি",
            report: "পরিসংখ্যান ও গবেষণা",
        },
        // List
        posts: "পোস্ট",
        newPost: "নতুন পোস্ট",
        searchPlaceholder: "শিরোনাম দিয়ে খুঁজুন…",
        filterAll: "সব",
        filterPublished: "প্রকাশিত",
        filterDrafts: "খসড়া",
        published: "প্রকাশিত",
        draft: "খসড়া",
        hasAudio: "অডিও",
        photoCount: (n: number) => `${n}টি ছবি`,
        empty: "এখনো কোনো পোস্ট নেই। “নতুন পোস্ট” চেপে প্রথমটি যোগ করুন।",
        noMatches: "এই খোঁজে কিছু পাওয়া যায়নি।",
        edit: "সম্পাদনা",
        publish: "প্রকাশ করুন",
        unpublish: "লুকান",
        pin: "শীর্ষে রাখুন",
        unpin: "শীর্ষ থেকে সরান",
        pinned: "শীর্ষে পিন করা",
        pinnedToast: "পোস্টটি এখন এই বিভাগের শীর্ষে দেখাবে।",
        pinnedDraftToast: "পিন হয়েছে। প্রকাশ করলে বিভাগের শীর্ষে দেখাবে।",
        unpinnedToast: "শীর্ষ থেকে সরানো হয়েছে।",
        remove: "মুছে ফেলুন",
        cancel: "বাতিল",
        confirmDelete: (title: string) =>
            `“${title}” এবং এর সংযুক্ত ছবি-ফাইল স্থায়ীভাবে মুছে যাবে।`,
        deleted: "পোস্টটি মুছে ফেলা হয়েছে।",
        // Form
        back: "তালিকায় ফিরুন",
        newTitle: "নতুন পোস্ট",
        editTitle: "পোস্ট সম্পাদনা",
        typeLabel: "কোন ধরনের পোস্ট?",
        basics: "মূল তথ্য",
        heading: "শিরোনাম",
        date: "তারিখ",
        location: "স্থান (ঐচ্ছিক)",
        locationPlaceholder: "যেমন: জাতীয় প্রেস ক্লাব, ঢাকা",
        cover: "কভার ছবি",
        coverHelp: "তালিকা ও শেয়ারে এই ছবিটি দেখাবে। না দিলে প্রথম গ্যালারি ছবিটি ব্যবহার হবে।",
        body: "লেখা",
        bodyHelp: "শিরোনাম, তালিকা, লিঙ্ক ও লেখার মাঝে ছবি যোগ করা যায়।",
        media: "ছবি, ভিডিও ও অডিও",
        mediaHint: "সবই ঐচ্ছিক — যা আছে শুধু সেটুকু যোগ করুন।",
        videoFile: "অথবা ছোট ভিডিও ফাইল আপলোড করুন",
        videoFileHelp: "সর্বোচ্চ ৫০ MB। বড় ভিডিও ইউটিউবে তুলে লিঙ্ক দিন।",
        source: "মূল সংবাদের উৎস",
        sourceHint: "কোন কোন সংবাদমাধ্যমে প্রকাশিত হয়েছে এবং তাদের লিঙ্ক। একাধিক হলে প্রতিটি আলাদা করে যোগ করুন।",
        sourceName: "সংবাদমাধ্যমের নাম",
        sourceNamePlaceholder: "যেমন: প্রথম আলো",
        sourceUrl: "মূল সংবাদের লিঙ্ক",
        sourceNumber: (n: number) => `উৎস ${n.toLocaleString("bn-BD")}`,
        addSource: "আরেকটি উৎস যোগ করুন",
        removeSource: "সরান",
        more: "আরও অপশন",
        moreHint: "সংযুক্ত নথি ও সাংবাদিকদের জন্য ফাইল",
        category: "ক্যাটাগরি (ঐচ্ছিক)",
        categoryNone: "কোনো ক্যাটাগরি নয়",
        categoryOld: "(আগের)",
        categoryHelp: "পোস্টটি কোন বিষয়ের। সাইটে ক্যাটাগরি অনুযায়ী ফিল্টার করা যায়; বাংলা ও ইংরেজি নাম দুটোই নিজে থেকে বসে যায়।",
        mediaKit: "সাংবাদিকদের জন্য ফাইল (Drive/Cloud লিঙ্ক)",
        pressFile: "প্রেস রিলিজ PDF/Doc লিঙ্ক",
        pressUpload: "অথবা প্রেস রিলিজ PDF আপলোড করুন",
        hdPhotos: "HD ছবির ফোল্ডার",
        rawVideo: "Raw ভিডিওর ফোল্ডার",
        httpsHelp: "https:// দিয়ে শুরু হওয়া লিঙ্ক দিন।",
        saveDraft: "খসড়া হিসেবে সংরক্ষণ",
        publishNow: "প্রকাশ করুন",
        saveChanges: "পরিবর্তন সংরক্ষণ",
        moveToDrafts: "খসড়ায় ফিরিয়ে নিন",
        saving: "সংরক্ষণ হচ্ছে…",
        translating: "অনুবাদ হচ্ছে…",
        autoTranslate: "খালি ইংরেজি ঘর AI দিয়ে পূরণ",
        autoTranslateHint:
            "সংরক্ষণের সময় যে ঘরগুলোর ইংরেজি খালি, সেগুলো বাংলা থেকে Claude দিয়ে অনুবাদ হবে।",
        translatedNote: (n: number) => `${n}টি ঘরের ইংরেজি AI দিয়ে পূরণ হয়েছে।`,
        translateFailed: "ইংরেজি অনুবাদ করা যায়নি — শুধু বাংলা দিয়েই সংরক্ষণ হচ্ছে।",
        saved: "পোস্ট সংরক্ষণ হয়েছে।",
        publishedToast: "পোস্টটি প্রকাশিত হয়েছে।",
        errTitle: "শিরোনাম লিখুন।",
        errSlug: "শিরোনামে অন্তত কিছু অক্ষর বা সংখ্যা থাকতে হবে।",
        errPhotos: (max: number) => `সর্বোচ্চ ${max}টি ছবি রাখা যাবে। অতিরিক্ত ছবি সরান।`,
        errAttachment: "প্রতিটি সংযুক্তিতে একটি সঠিক https:// লিঙ্ক দিন অথবা অসম্পূর্ণটি সরান।",
    },
    en: {
        sections: {
            press_media: "Media Center",
            news_archive: "Research & Case Studies",
        },
        sectionHints: {
            press_media: "News & events, press releases, media coverage",
            news_archive: "Case studies, statistics and research reports",
        },
        sectionLabel: "Where is it published?",
        sectionHelp: "Which page of the site shows the post. Switching later keeps everything you've entered.",
        sectionFilter: "Section",
        statusFilter: "Status",
        allSections: "All sections",
        types: {
            news_events: "News & Events",
            press_release: "Press Release",
            media_coverage: "Media Coverage",
            case_study: "Case Study",
            report: "Statistics & Research",
        },
        posts: "Posts",
        newPost: "New post",
        searchPlaceholder: "Search by title…",
        filterAll: "All",
        filterPublished: "Published",
        filterDrafts: "Drafts",
        published: "Published",
        draft: "Draft",
        hasAudio: "Audio",
        photoCount: (n: number) => `${n} photo${n === 1 ? "" : "s"}`,
        empty: "No posts yet. Press “New post” to add the first one.",
        noMatches: "Nothing matches this search.",
        edit: "Edit",
        publish: "Publish",
        unpublish: "Unpublish",
        pin: "Pin to top",
        unpin: "Unpin",
        pinned: "Pinned",
        pinnedToast: "This post now leads its section's page.",
        pinnedDraftToast: "Pinned. It will lead the section once published.",
        unpinnedToast: "Unpinned.",
        remove: "Delete",
        cancel: "Cancel",
        confirmDelete: (title: string) =>
            `“${title}” and its attached photos and files will be permanently deleted.`,
        deleted: "The post was deleted.",
        back: "Back to the list",
        newTitle: "New post",
        editTitle: "Edit post",
        typeLabel: "What kind of post is it?",
        basics: "The basics",
        heading: "Title",
        date: "Date",
        location: "Place (optional)",
        locationPlaceholder: "e.g. National Press Club, Dhaka",
        cover: "Cover photo",
        coverHelp:
            "Shown in lists and when shared. If left empty, the first gallery photo is used.",
        body: "Text",
        bodyHelp: "Headings, lists, links and images within the text are supported.",
        media: "Photos, video and audio",
        mediaHint: "All optional — add only what you have.",
        videoFile: "Or upload a small video file",
        videoFileHelp: "Up to 50 MB. Put longer videos on YouTube and paste the link.",
        source: "Original sources",
        sourceHint: "Which outlets published it, and the links. Add each outlet separately.",
        sourceName: "Outlet name",
        sourceNamePlaceholder: "e.g. Prothom Alo",
        sourceUrl: "Link to the original story",
        sourceNumber: (n: number) => `Source ${n}`,
        addSource: "Add another source",
        removeSource: "Remove",
        more: "More options",
        moreHint: "Attached documents and files for journalists",
        category: "Category (optional)",
        categoryNone: "No category",
        categoryOld: "(earlier)",
        categoryHelp: "What the post is about. Visitors can filter by it on the site; the Bengali and English names are filled in for you.",
        mediaKit: "Files for journalists (Drive/Cloud links)",
        pressFile: "Press release PDF/Doc link",
        pressUpload: "Or upload the press release PDF",
        hdPhotos: "HD photos folder",
        rawVideo: "Raw video folder",
        httpsHelp: "Use a link that starts with https://.",
        saveDraft: "Save as draft",
        publishNow: "Publish",
        saveChanges: "Save changes",
        moveToDrafts: "Move back to drafts",
        saving: "Saving…",
        translating: "Translating…",
        autoTranslate: "Fill empty English with AI",
        autoTranslateHint:
            "On save, every field whose English is blank is translated from the Bengali by Claude.",
        translatedNote: (n: number) =>
            `English filled in by AI for ${n} ${n === 1 ? "field" : "fields"}.`,
        translateFailed: "Couldn't translate the English — saving with the Bengali only.",
        saved: "The post was saved.",
        publishedToast: "The post is now published.",
        errTitle: "Add a title.",
        errSlug: "The title needs at least a few letters or numbers.",
        errPhotos: (max: number) => `Up to ${max} photos are allowed. Remove the extra ones.`,
        errAttachment:
            "Give every attachment a valid https:// link, or remove the unfinished one.",
    },
};

type Copy = (typeof copy)[AdminLocale];

const s = (v: string | null | undefined) => v ?? "";

/** What a new post in each subsection is stored as. */
const typeForSubsection: Record<ArchiveSubsection, ArchiveContentType> = {
    news_events: "event",
    press_release: "press_release",
    media_coverage: "media_coverage",
    case_study: "case_study",
    report: "report",
};

/**
 * Everything a row stores. The form shows only part of it; the rest (event
 * notices, the separate press-release text, the slug…) rides along untouched
 * so that saving an older entry through the simpler form never erases it.
 */
type Draft = {
    id: string | null;
    slug: string;
    content_type: ArchiveContentType;
    event_status: string;
    heading: string;
    heading_en: string;
    body: string;
    body_en: string;
    category: string;
    category_en: string;
    location: string;
    location_en: string;
    event_date: string;
    cover_image_url: string | null;
    /** YouTube / Facebook links, in order; video_url is written from the first. */
    videos: ListItemDraft[];
    video_file_url: string | null;
    notice_body: string;
    notice_body_en: string;
    post_event_body: string;
    post_event_body_en: string;
    press_release_body: string;
    press_release_body_en: string;
    press_release_url: string;
    hd_photos_url: string;
    raw_video_url: string;
    audios: ListItemDraft[];
    pdfs: ListItemDraft[];
    sources: SourceDraft[];
    is_published: boolean;
    photos: GalleryPhoto[];
    attachments: AttachmentDraft[];
};

type SourceDraft = { name: string; name_en: string; url: string };

const emptySource = (): SourceDraft => ({ name: "", name_en: "", url: "" });

const emptyDraft = (section: ArchiveSection): Draft => ({
    id: null,
    slug: "",
    content_type: typeForSubsection[subsectionsBySection[section][0]],
    event_status: "",
    heading: "",
    heading_en: "",
    body: "",
    body_en: "",
    category: "",
    category_en: "",
    location: "",
    location_en: "",
    // Most posts are about something that just happened.
    event_date: new Date().toISOString().slice(0, 10),
    cover_image_url: null,
    videos: [],
    video_file_url: null,
    notice_body: "",
    notice_body_en: "",
    post_event_body: "",
    post_event_body_en: "",
    press_release_body: "",
    press_release_body_en: "",
    press_release_url: "",
    hd_photos_url: "",
    raw_video_url: "",
    audios: [],
    pdfs: [],
    sources: [emptySource()],
    is_published: false,
    photos: [],
    attachments: [],
});

const toDraft = (entry: ArchiveEntry): Draft => ({
    id: entry.id,
    slug: entry.slug,
    content_type: entry.content_type,
    event_status: entry.event_status ?? "",
    heading: entry.heading,
    heading_en: s(entry.heading_en),
    body: s(entry.body),
    body_en: s(entry.body_en),
    category: s(entry.category),
    category_en: s(entry.category_en),
    location: s(entry.location),
    location_en: s(entry.location_en),
    event_date: s(entry.event_date),
    cover_image_url: entry.cover_image_url,
    videos: toListDraft(entry.videos),
    video_file_url: entry.video_file_url,
    notice_body: s(entry.notice_body),
    notice_body_en: s(entry.notice_body_en),
    post_event_body: s(entry.post_event_body),
    post_event_body_en: s(entry.post_event_body_en),
    press_release_body: s(entry.press_release_body),
    press_release_body_en: s(entry.press_release_body_en),
    press_release_url: s(entry.press_release_url),
    hd_photos_url: s(entry.hd_photos_url),
    raw_video_url: s(entry.raw_video_url),
    audios: toListDraft(entry.audios),
    pdfs: toListDraft(entry.pdfs),
    sources: entry.sources.length
        ? entry.sources.map((source) => ({
              name: s(source.name),
              name_en: s(source.name_en),
              url: s(source.url),
          }))
        : [emptySource()],
    is_published: entry.is_published,
    photos: entry.photos.map((photo) => ({
        url: photo.image_url,
        caption: s(photo.caption),
        caption_en: s(photo.caption_en),
    })),
    attachments: entry.attachments.map((attachment) => ({
        kind: attachment.kind,
        label: s(attachment.label),
        label_en: s(attachment.label_en),
        url: attachment.file_url,
        mime_type: s(attachment.mime_type),
    })),
});

/**
 * How the post is presented, worked out from what it contains so the editor
 * never has to choose: a video if it has one, a photo gallery if it is mostly
 * pictures, otherwise an article. A video post may only keep a few supporting
 * photos, so one with a full gallery is filed as the gallery instead — its
 * video still plays on the page.
 */
function presentationOf(draft: Draft): PostKind {
    const hasVideo = Boolean(draft.videos.some((video) => video.url.trim()) || draft.video_file_url);
    const photos = draft.photos.length;
    const hasText = draft.body.replace(/<[^>]*>/g, "").trim().length > 0;

    if (hasVideo && photos <= MAX_ARCHIVE_REFERENCE_PHOTOS) return "video";
    if (photos > MAX_ARCHIVE_REFERENCE_PHOTOS || (photos > 0 && !hasText)) return "photo";
    return "article";
}

type StatusFilter = "all" | "published" | "drafts";

/**
 * Editor for one public section's posts — the Media Center or Research & Case
 * Studies. The page hands over only that section's rows.
 *
 * Deliberately small: a list, and one short form. The URL slug, the section
 * and the presentation are all derived, and rarely used fields sit behind
 * "More options" instead of in the editor's way.
 */
const textOf = (html: string) => html.replace(/<[^>]*>/g, "").trim();

/**
 * The fields whose English is still blank but whose Bengali is not, keyed for
 * one batched translation call. Only fields the form shows — legacy text it
 * carries through hidden is never rewritten behind the editor's back.
 */
function englishGaps(draft: Draft): Record<string, string> {
    const gaps: Record<string, string> = {};
    const add = (key: string, bn: string, en: string) => {
        if (textOf(bn) && !textOf(en)) gaps[key] = bn;
    };
    add("heading", draft.heading, draft.heading_en);
    add("location", draft.location, draft.location_en);
    add("body", draft.body, draft.body_en);
    add("category", draft.category, draft.category_en);
    draft.sources.forEach((source, i) => add(`source.${i}`, source.name, source.name_en));
    for (const [prefix, items] of [["pdf", draft.pdfs], ["video", draft.videos], ["audio", draft.audios]] as const) {
        items.forEach((item, i) => add(`${prefix}.${i}`, item.label, item.label_en));
    }
    draft.photos.forEach((photo, i) => add(`photo.${i}`, photo.caption, photo.caption_en));
    draft.attachments.forEach((item, i) => add(`attachment.${i}`, item.label, item.label_en));
    return gaps;
}

/** Fills only what is still blank, so text typed while translating survives. */
function withEnglish(draft: Draft, en: Record<string, string>): Draft {
    const fill = (current: string, key: string) =>
        textOf(current) ? current : en[key] || current;
    return {
        ...draft,
        heading_en: fill(draft.heading_en, "heading"),
        location_en: fill(draft.location_en, "location"),
        body_en: fill(draft.body_en, "body"),
        category_en: fill(draft.category_en, "category"),
        sources: draft.sources.map((source, i) => ({
            ...source,
            name_en: fill(source.name_en, `source.${i}`),
        })),
        pdfs: draft.pdfs.map((item, i) => ({ ...item, label_en: fill(item.label_en, `pdf.${i}`) })),
        videos: draft.videos.map((item, i) => ({ ...item, label_en: fill(item.label_en, `video.${i}`) })),
        audios: draft.audios.map((item, i) => ({ ...item, label_en: fill(item.label_en, `audio.${i}`) })),
        photos: draft.photos.map((photo, i) => ({
            ...photo,
            caption_en: fill(photo.caption_en, `photo.${i}`),
        })),
        attachments: draft.attachments.map((item, i) => ({
            ...item,
            label_en: fill(item.label_en, `attachment.${i}`),
        })),
    };
}

function toFormData(d: Draft, slug: string, publish: boolean): FormData {
    const body = new FormData();
    if (d.id) body.append("id", d.id);
    body.append("slug", slug);
    body.append("kind", presentationOf(d));
    body.append("section", sectionForContentType[d.content_type]);
    body.append("content_type", d.content_type);
    body.append("event_status", d.content_type === "event" ? d.event_status : "");
    body.append("heading", d.heading);
    body.append("heading_en", d.heading_en);
    body.append("body", d.body);
    body.append("body_en", d.body_en);
    body.append("category", d.category);
    body.append("category_en", d.category_en);
    body.append("location", d.location);
    body.append("location_en", d.location_en);
    body.append("event_date", d.event_date);
    if (d.cover_image_url) body.append("cover_image_url", d.cover_image_url);
    if (d.video_file_url) body.append("video_file_url", d.video_file_url);
    body.append("notice_body", d.notice_body);
    body.append("notice_body_en", d.notice_body_en);
    body.append("post_event_body", d.post_event_body);
    body.append("post_event_body_en", d.post_event_body_en);
    body.append("press_release_body", d.press_release_body);
    body.append("press_release_body_en", d.press_release_body_en);
    body.append("press_release_url", d.press_release_url);
    body.append("hd_photos_url", d.hd_photos_url);
    body.append("raw_video_url", d.raw_video_url);
    // Three ordered lists as parallel fields; boxes left empty are skipped.
    for (const [prefix, items] of [
        ["pdf", d.pdfs],
        ["video", d.videos],
        ["audio", d.audios],
    ] as const) {
        for (const item of items) {
            if (!item.url.trim()) continue;
            body.append(`${prefix}_url`, item.url.trim());
            body.append(`${prefix}_label`, item.label);
            body.append(`${prefix}_label_en`, item.label_en);
            if (prefix === "video") body.append("video_vertical", String(item.vertical));
        }
    }
    d.sources.forEach((source) => {
        body.append("source_item_name", source.name);
        body.append("source_item_name_en", source.name_en);
        body.append("source_item_url", source.url);
    });

    d.photos.forEach((photo) => {
        body.append("photo_url", photo.url);
        body.append("photo_caption", photo.caption);
        body.append("photo_caption_en", photo.caption_en);
    });

    d.attachments.forEach((attachment) => {
        body.append("attachment_kind", attachment.kind);
        body.append("attachment_label", attachment.label);
        body.append("attachment_label_en", attachment.label_en);
        body.append("attachment_url", attachment.url);
        body.append("attachment_mime_type", attachment.mime_type);
    });

    body.append("is_published", String(publish));
    return body;
}

export function ArchiveManager({
    entries,
    initialSection,
}: {
    /** Every post, from both public sections. */
    entries: ArchiveEntry[];
    /** The section the list opens on (from ?section=), or both. */
    initialSection: ArchiveSection | null;
}) {
    const router = useRouter();
    const locale = useAdminLocale();
    const t = copy[locale];
    const [pending, startTransition] = useTransition();
    const [translating, setTranslating] = useState(false);
    const [draft, setDraft] = useState<Draft | null>(null);
    const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
    const [query, setQuery] = useState("");
    const [status, setStatus] = useState<StatusFilter>("all");
    const [sectionShown, setSectionShown] = useState<ArchiveSection | "all">(initialSection ?? "all");

    const rows = useMemo(() => {
        const needle = query.trim().toLowerCase();
        return entries
            .filter((entry) => sectionShown === "all" || sectionForContentType[entry.content_type] === sectionShown)
            .filter((entry) =>
                status === "all"
                    ? true
                    : status === "published"
                      ? entry.is_published
                      : !entry.is_published
            )
            .filter(
                (entry) =>
                    !needle ||
                    `${entry.heading} ${entry.heading_en ?? ""}`.toLowerCase().includes(needle)
            )
            // Newest first, matching the order visitors see; undated drafts lead.
            .sort((a, b) => (b.event_date ?? "9999").localeCompare(a.event_date ?? "9999"));
    }, [entries, query, status, sectionShown]);

    const patch = (changes: Partial<Draft>) =>
        setDraft((d) => (d ? { ...d, ...changes } : d));

    const togglePublished = (entry: ArchiveEntry) => {
        const body = new FormData();
        body.append("id", entry.id);
        body.append("is_published", String(!entry.is_published));

        startTransition(async () => {
            const result = await toggleArchivePublished(body);
            if (!result.ok) toast.error(result.error);
            router.refresh();
        });
    };

    // One pin per section: the action unpins the rest of the section.
    const togglePinned = (entry: ArchiveEntry) => {
        const pinning = !entry.pinned_at;
        const body = new FormData();
        body.append("id", entry.id);
        body.append("pinned", String(pinning));

        startTransition(async () => {
            const result = await setArchivePinned(body);
            if (!result.ok) toast.error(result.error);
            else
                toast.success(
                    !pinning ? t.unpinnedToast : entry.is_published ? t.pinnedToast : t.pinnedDraftToast
                );
            router.refresh();
        });
    };

    const remove = (entry: ArchiveEntry) => {
        const body = new FormData();
        body.append("id", entry.id);
        setConfirmingDelete(null);

        startTransition(async () => {
            const result = await deleteArchiveEntry(body);
            if (!result.ok) toast.error(result.error);
            else toast.success(t.deleted);
            router.refresh();
        });
    };

    const save = (publish: boolean, fillEnglish: boolean) => {
        if (!draft) return;
        if (!draft.heading.trim()) {
            toast.error(t.errTitle);
            return;
        }
        if (draft.photos.length > MAX_ARCHIVE_PHOTOS) {
            toast.error(t.errPhotos(MAX_ARCHIVE_PHOTOS));
            return;
        }
        const hasInvalidAttachment = draft.attachments.some((attachment) => {
            try {
                return new URL(attachment.url).protocol !== "https:";
            } catch {
                return true;
            }
        });
        if (hasInvalidAttachment) {
            toast.error(t.errAttachment);
            return;
        }

        const gaps = fillEnglish ? englishGaps(draft) : {};
        const translate = Object.keys(gaps).length > 0;
        // Outside the transition: an update made inside it would not show
        // until the whole save finished.
        if (translate) setTranslating(true);

        startTransition(async () => {
            let current = draft;
            let filled = 0;

            if (translate) {
                // A dropped connection counts as a failed translation, not a failed save.
                const translated = await translateToEnglish(gaps).catch(() => null);
                setTranslating(false);

                if (translated?.ok && translated.data) {
                    const english = translated.data;
                    filled = Object.values(english).filter(Boolean).length;
                    current = withEnglish(draft, english);
                    // Into the form too, so a failed save still keeps them.
                    setDraft((d) => (d ? withEnglish(d, english) : d));
                } else {
                    // The site falls back to Bengali, so a translation outage
                    // must not block saving.
                    toast.warning(t.translateFailed, {
                        description: translated && !translated.ok ? translated.error : undefined,
                    });
                }
            }

            // Existing posts keep their address; a new one gets it from the
            // title — the English one when there is one, translated or typed.
            const slug = current.id
                ? current.slug.trim()
                : archiveSlugFromTitle(current.heading_en.trim() || current.heading);
            if (!isArchiveSlug(slug)) {
                toast.error(t.errSlug);
                return;
            }

            const body = toFormData(current, slug, publish);
            const result = current.id
                ? await updateArchiveEntry(body)
                : await createArchiveEntry(body);

            if (!result.ok) {
                toast.error(result.error);
                return;
            }

            toast.success(publish && !current.is_published ? t.publishedToast : t.saved, {
                description: filled > 0 ? t.translatedNote(filled) : undefined,
            });
            setDraft(null);
            router.refresh();
        });
    };

    if (draft) {
        return (
            <PostForm
                draft={draft}
                patch={patch}
                pending={pending}
                translating={translating}
                t={t}
                onCancel={() => setDraft(null)}
                onSave={save}
            />
        );
    }

    // Status counts follow the section shown; section counts cover everything.
    const shown = entries.filter(
        (entry) => sectionShown === "all" || sectionForContentType[entry.content_type] === sectionShown
    );
    const filters: { value: StatusFilter; label: string; count: number }[] = [
        { value: "all", label: t.filterAll, count: shown.length },
        {
            value: "published",
            label: t.filterPublished,
            count: shown.filter((entry) => entry.is_published).length,
        },
        {
            value: "drafts",
            label: t.filterDrafts,
            count: shown.filter((entry) => !entry.is_published).length,
        },
    ];
    const sectionFilters: { value: ArchiveSection | "all"; label: string; count: number }[] = [
        { value: "all", label: t.allSections, count: entries.length },
        ...archiveSections.map((value) => ({
            value,
            label: t.sections[value],
            count: entries.filter((entry) => sectionForContentType[entry.content_type] === value).length,
        })),
    ];
    const segment = (selected: boolean) =>
        cn(
            "inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-ui",
            selected ? "bg-surface text-brand-800 shadow-xs" : "text-ink-600 hover:text-ink-900"
        );
    const dateFormat = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", {
        dateStyle: "medium",
    });

    return (
        <div className="rounded-xl border border-ink-200 bg-surface p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-base font-semibold text-ink-900">{t.posts}</h2>
                <Button
                    type="button"
                    // A new post starts in the section being looked at.
                    onClick={() => setDraft(emptyDraft(sectionShown === "all" ? "press_media" : sectionShown))}
                    disabled={pending}
                >
                    <Plus aria-hidden="true" />
                    {t.newPost}
                </Button>
            </div>

            {entries.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                    <div
                        role="group"
                        aria-label={t.sectionFilter}
                        className="flex max-w-full flex-wrap gap-1 rounded-lg bg-surface-sunken p-1"
                    >
                        {sectionFilters.map((filter) => (
                            <button
                                key={filter.value}
                                type="button"
                                aria-pressed={sectionShown === filter.value}
                                onClick={() => setSectionShown(filter.value)}
                                className={segment(sectionShown === filter.value)}
                            >
                                {filter.label}
                                <span className="text-xs text-ink-500 tabular-nums">{filter.count}</span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {entries.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-3">
                    <div role="group" aria-label={t.statusFilter} className="flex gap-1 rounded-lg bg-surface-sunken p-1">
                        {filters.map((filter) => (
                            <button
                                key={filter.value}
                                type="button"
                                aria-pressed={status === filter.value}
                                onClick={() => setStatus(filter.value)}
                                className={segment(status === filter.value)}
                            >
                                {filter.label}
                                <span className="text-xs text-ink-500 tabular-nums">
                                    {filter.count}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="relative min-w-52 flex-1">
                        <Search
                            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400"
                            aria-hidden="true"
                        />
                        <Input
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder={t.searchPlaceholder}
                            aria-label={t.searchPlaceholder}
                            className="pl-9"
                        />
                    </div>
                </div>
            )}

            {rows.length === 0 ? (
                <p className="mt-6 rounded-xl border border-dashed border-ink-300 px-6 py-12 text-center text-sm text-ink-500">
                    {entries.length === 0 ? t.empty : t.noMatches}
                </p>
            ) : (
                <ul className="mt-5 divide-y divide-ink-200 rounded-xl border border-ink-200">
                    {rows.map((entry) => {
                        const cover = archiveCover(entry);

                        return (
                            <li key={entry.id} className="flex flex-wrap items-center gap-4 p-3 sm:p-4">
                                <span className="relative flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-brand-50">
                                    {cover ? (
                                        <Image
                                            src={cover}
                                            alt=""
                                            fill
                                            unoptimized
                                            sizes="80px"
                                            className="object-cover"
                                        />
                                    ) : (
                                        <ImageOff className="size-5 text-brand-600" aria-hidden="true" />
                                    )}
                                </span>

                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-ink-900">
                                        {entry.heading}
                                    </p>
                                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-ink-500">
                                        <Badge tone={entry.is_published ? "success" : "neutral"} size="sm">
                                            {entry.is_published ? t.published : t.draft}
                                        </Badge>
                                        {entry.pinned_at && (
                                            <span className="inline-flex items-center gap-1 font-semibold text-ochre-700">
                                                <Pin className="size-3.5" aria-hidden="true" />
                                                {t.pinned}
                                            </span>
                                        )}
                                        <span className="font-medium text-brand-700">
                                            {sectionShown === "all" &&
                                                `${t.sections[sectionForContentType[entry.content_type]]} · `}
                                            {t.types[subsectionForContentType(entry.content_type)]}
                                        </span>
                                        {entry.event_date && (
                                            <span className="inline-flex items-center gap-1">
                                                <CalendarDays className="size-3.5" aria-hidden="true" />
                                                {dateFormat.format(new Date(`${entry.event_date}T00:00:00`))}
                                            </span>
                                        )}
                                        {entry.photos.length > 0 && (
                                            <span>{t.photoCount(entry.photos.length)}</span>
                                        )}
                                        {entry.audio_url && (
                                            <span className="inline-flex items-center gap-1">
                                                <Music2 className="size-3.5" aria-hidden="true" />
                                                {t.hasAudio}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-1.5">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => setDraft(toDraft(entry))}
                                        disabled={pending}
                                    >
                                        <Pencil aria-hidden="true" />
                                        {t.edit}
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => togglePublished(entry)}
                                        disabled={pending}
                                    >
                                        {entry.is_published ? (
                                            <EyeOff aria-hidden="true" />
                                        ) : (
                                            <Eye aria-hidden="true" />
                                        )}
                                        {entry.is_published ? t.unpublish : t.publish}
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => togglePinned(entry)}
                                        disabled={pending}
                                        aria-pressed={Boolean(entry.pinned_at)}
                                    >
                                        {entry.pinned_at ? (
                                            <PinOff aria-hidden="true" />
                                        ) : (
                                            <Pin aria-hidden="true" />
                                        )}
                                        {entry.pinned_at ? t.unpin : t.pin}
                                    </Button>
                                    <button
                                        type="button"
                                        onClick={() => setConfirmingDelete(entry.id)}
                                        disabled={pending}
                                        className="flex size-9 items-center justify-center rounded-lg text-danger transition-ui hover:bg-danger-soft"
                                        aria-label={t.remove}
                                    >
                                        <Trash2 className="size-4" />
                                    </button>
                                </div>

                                {confirmingDelete === entry.id && (
                                    <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-danger-line bg-danger-soft px-4 py-3">
                                        <p className="text-sm text-danger">
                                            {t.confirmDelete(entry.heading)}
                                        </p>
                                        <div className="flex gap-2">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => setConfirmingDelete(null)}
                                            >
                                                {t.cancel}
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="danger"
                                                disabled={pending}
                                                onClick={() => remove(entry)}
                                            >
                                                {t.remove}
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}

function Card({
    title,
    hint,
    children,
}: {
    title: string;
    hint?: string;
    children: React.ReactNode;
}) {
    return (
        <section className="rounded-xl border border-ink-200 bg-surface p-5 shadow-xs sm:p-6">
            <h3 className="text-base font-semibold text-ink-900">{title}</h3>
            {hint && <p className="mt-1 text-sm text-ink-500">{hint}</p>}
            <div className="mt-5 space-y-5">{children}</div>
        </section>
    );
}

function LinkField({
    label,
    value,
    onChange,
    placeholder,
    helper,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    helper?: string;
}) {
    return (
        <Field label={label} helper={helper}>
            {(props) => (
                <Input
                    {...props}
                    type="url"
                    inputMode="url"
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder={placeholder}
                    autoCapitalize="none"
                    spellCheck={false}
                />
            )}
        </Field>
    );
}

/** The one-page post form. Replaces the list while open. */
function PostForm({
    draft,
    patch,
    pending,
    translating,
    t,
    onCancel,
    onSave,
}: {
    draft: Draft;
    patch: (changes: Partial<Draft>) => void;
    pending: boolean;
    translating: boolean;
    t: Copy;
    onCancel: () => void;
    onSave: (publish: boolean, fillEnglish: boolean) => void;
}) {
    const [fillEnglish, setFillEnglish] = useState(true);
    const locale = useAdminLocale();
    const active = subsectionForContentType(draft.content_type);
    // The section is the content type's, never stored on its own; the switch
    // below only changes the type. Every field shows for both sections, and
    // switching hides nothing and clears nothing.
    const section = sectionForContentType[draft.content_type];
    // Switching back restores the type the post had there, so an event
    // doesn't come back as plain news.
    const [typeIn, setTypeIn] = useState<Partial<Record<ArchiveSection, ArchiveContentType>>>(() => ({
        [section]: draft.content_type,
    }));
    const chooseSection = (next: ArchiveSection) => {
        if (next === section) return;
        setTypeIn((current) => ({ ...current, [section]: draft.content_type }));
        patch({ content_type: typeIn[next] ?? typeForSubsection[subsectionsBySection[next][0]] });
    };
    // A category from before the fixed list stays on the post, shown as its
    // own option, until the editor picks another.
    const listed = archiveCategories.findIndex((option) => option.bn === draft.category.trim());
    const categoryValue = listed >= 0 ? String(listed) : draft.category.trim() ? "earlier" : "";
    // Open the extras when an older post already has something in them.
    const moreInUse = Boolean(
        draft.attachments.length ||
            draft.press_release_url ||
            draft.hd_photos_url ||
            draft.raw_video_url
    );

    const setSource = (index: number, changes: Partial<SourceDraft>) =>
        patch({
            sources: draft.sources.map((source, i) => (i === index ? { ...source, ...changes } : source)),
        });

    const sourceFields = (
        <div className="space-y-4">
            {draft.sources.map((source, index) => (
                <div
                    key={index}
                    className={cn(
                        "space-y-4",
                        draft.sources.length > 1 && "rounded-xl border border-ink-200 p-4"
                    )}
                >
                    {draft.sources.length > 1 && (
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-sm font-semibold text-ink-800">
                                {t.sourceNumber(index + 1)}
                            </span>
                            <button
                                type="button"
                                onClick={() =>
                                    patch({ sources: draft.sources.filter((_, i) => i !== index) })
                                }
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-danger transition-ui hover:bg-danger-soft"
                            >
                                <Trash2 className="size-4" aria-hidden="true" />
                                {t.removeSource}
                            </button>
                        </div>
                    )}
                    <BilingualField
                        label={t.sourceName}
                        value={source.name}
                        onChange={(v) => setSource(index, { name: v })}
                        valueEn={source.name_en}
                        onChangeEn={(v) => setSource(index, { name_en: v })}
                        placeholder={t.sourceNamePlaceholder}
                    />
                    <LinkField
                        label={t.sourceUrl}
                        value={source.url}
                        onChange={(value) => setSource(index, { url: value })}
                        placeholder="https://…"
                    />
                </div>
            ))}
            {draft.sources.length < MAX_ARCHIVE_SOURCES && (
                <button
                    type="button"
                    onClick={() => patch({ sources: [...draft.sources, emptySource()] })}
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-dashed border-ink-300 px-4 text-sm font-medium text-ink-700 transition-ui hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800"
                >
                    <Plus className="size-4" aria-hidden="true" />
                    {t.addSource}
                </button>
            )}
        </div>
    );

    return (
        <div className="space-y-5 pb-24">
            <div>
                <button
                    type="button"
                    onClick={onCancel}
                    className="-ms-2 inline-flex h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-ink-600 transition-ui hover:text-brand-800"
                >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    {t.back}
                </button>
                <h2 className="mt-1 text-xl tracking-tight text-ink-900">
                    {draft.id ? t.editTitle : t.newTitle}
                </h2>
            </div>

            <Card title={t.sectionLabel} hint={t.sectionHelp}>
                <div role="group" aria-label={t.sectionLabel} className="grid gap-2 sm:grid-cols-2">
                    {archiveSections.map((option) => {
                        const selected = option === section;
                        const Icon = option === "press_media" ? Newspaper : BookOpen;
                        return (
                            <button
                                key={option}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => chooseSection(option)}
                                className={cn(
                                    "flex min-h-11 items-start gap-3 rounded-xl border p-4 text-left transition-ui",
                                    selected
                                        ? "border-brand-800 bg-brand-50 ring-1 ring-brand-800"
                                        : "border-ink-300 bg-surface hover:border-brand-400"
                                )}
                            >
                                <Icon
                                    className={cn("mt-0.5 size-5 shrink-0", selected ? "text-brand-800" : "text-ink-500")}
                                    aria-hidden="true"
                                />
                                <span className="min-w-0">
                                    <span
                                        className={cn(
                                            "block text-sm font-semibold",
                                            selected ? "text-brand-900" : "text-ink-800"
                                        )}
                                    >
                                        {t.sections[option]}
                                    </span>
                                    <span className="mt-0.5 block text-xs text-ink-500">{t.sectionHints[option]}</span>
                                </span>
                            </button>
                        );
                    })}
                </div>
            </Card>

            <Card title={t.typeLabel}>
                <div className="flex flex-wrap gap-2">
                    {subsectionsBySection[section].map((option) => {
                        const selected = option === active;
                        return (
                            <button
                                key={option}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => {
                                    // Keep an older entry's exact type while its
                                    // tab stays the same (event vs news).
                                    if (!selected) {
                                        patch({ content_type: typeForSubsection[option] });
                                    }
                                }}
                                className={cn(
                                    "inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-medium transition-ui",
                                    selected
                                        ? "border-brand-800 bg-brand-800 text-white"
                                        : "border-ink-300 bg-surface text-ink-700 hover:border-brand-400 hover:text-brand-800"
                                )}
                            >
                                {t.types[option]}
                            </button>
                        );
                    })}
                </div>
                <Field label={t.category} helper={t.categoryHelp}>
                    {(props) => (
                        <select
                            {...props}
                            value={categoryValue}
                            onChange={(event) => {
                                const value = event.target.value;
                                if (value === "earlier") return;
                                const picked = value ? archiveCategories[Number(value)] : null;
                                patch({ category: picked?.bn ?? "", category_en: picked?.en ?? "" });
                            }}
                            className="h-11 w-full min-w-0 rounded-lg border border-input bg-surface px-3 text-base text-foreground transition-ui outline-none hover:border-ink-400 focus:border-brand-600"
                        >
                            <option value="">{t.categoryNone}</option>
                            {archiveCategories.map((option, index) => (
                                <option key={option.bn} value={index}>
                                    {locale === "en" ? option.en : option.bn}
                                </option>
                            ))}
                            {categoryValue === "earlier" && (
                                <option value="earlier">
                                    {(locale === "en" && draft.category_en) || draft.category} {t.categoryOld}
                                </option>
                            )}
                        </select>
                    )}
                </Field>
            </Card>

            <Card title={t.basics}>
                <BilingualField
                    label={t.heading}
                    required
                    multiline
                    rows={2}
                    value={draft.heading}
                    onChange={(v) => patch({ heading: v })}
                    valueEn={draft.heading_en}
                    onChangeEn={(v) => patch({ heading_en: v })}
                />

                <div className="grid gap-5 sm:grid-cols-[12rem_minmax(0,1fr)]">
                    <Field label={t.date}>
                        {(props) => (
                            <Input
                                {...props}
                                type="date"
                                value={draft.event_date}
                                onChange={(event) => patch({ event_date: event.target.value })}
                            />
                        )}
                    </Field>
                    <BilingualField
                        label={t.location}
                        value={draft.location}
                        onChange={(v) => patch({ location: v })}
                        valueEn={draft.location_en}
                        onChangeEn={(v) => patch({ location_en: v })}
                        placeholder={t.locationPlaceholder}
                    />
                </div>

                <MediaField
                    label={t.cover}
                    accept="image"
                    folder="archive"
                    value={draft.cover_image_url}
                    onChange={(url) => patch({ cover_image_url: url })}
                    helper={t.coverHelp}
                    crop="wide"
                    // The drop area is 16:9 at full width — half a screen of
                    // empty box in a form meant to be short.
                    className="sm:max-w-md"
                />

                <EditorialTextField
                    label={t.body}
                    rows={8}
                    value={draft.body}
                    onChange={(v) => patch({ body: v })}
                    valueEn={draft.body_en}
                    onChangeEn={(v) => patch({ body_en: v })}
                    helper={t.bodyHelp}
                />
            </Card>

            <Card title={t.source} hint={t.sourceHint}>
                {sourceFields}
            </Card>

            <Card title={t.media} hint={t.mediaHint}>
                <ArchiveGalleryEditor
                    photos={draft.photos}
                    onChange={(photos) => patch({ photos })}
                    max={MAX_ARCHIVE_PHOTOS}
                    mode="gallery"
                />

                <div className="space-y-4 border-t border-ink-200 pt-5">
                    <ArchiveListEditor
                        kind="video"
                        items={draft.videos}
                        onChange={(videos) => patch({ videos })}
                    />
                    <MediaField
                        label={t.videoFile}
                        accept="video"
                        folder="archive"
                        value={draft.video_file_url}
                        onChange={(url) => patch({ video_file_url: url })}
                        helper={t.videoFileHelp}
                        className="sm:max-w-md"
                    />
                </div>

                <div className="border-t border-ink-200 pt-5">
                    <ArchiveListEditor
                        kind="audio"
                        items={draft.audios}
                        onChange={(audios) => patch({ audios })}
                    />
                </div>

                <div className="border-t border-ink-200 pt-5">
                    <ArchiveListEditor
                        kind="pdf"
                        items={draft.pdfs}
                        onChange={(pdfs) => patch({ pdfs })}
                    />
                </div>
            </Card>

            <details
                open={moreInUse || undefined}
                className="group rounded-xl border border-ink-200 bg-surface shadow-xs"
            >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
                    <span>
                        <span className="block text-base font-semibold text-ink-900">{t.more}</span>
                        <span className="mt-1 block text-sm text-ink-500">{t.moreHint}</span>
                    </span>
                    <ChevronDown
                        className="size-5 shrink-0 text-ink-500 transition-ui group-open:rotate-180"
                        aria-hidden="true"
                    />
                </summary>

                <div className="space-y-6 border-t border-ink-200 p-5 sm:p-6">
                    <div>
                        <ArchiveAttachmentsEditor
                            attachments={draft.attachments}
                            onChange={(attachments) => patch({ attachments })}
                            max={MAX_ARCHIVE_ATTACHMENTS}
                        />
                    </div>

                    <div className="space-y-5 border-t border-ink-200 pt-6">
                        <h4 className="text-sm font-semibold text-ink-900">{t.mediaKit}</h4>
                        <div className="grid gap-5 sm:grid-cols-2">
                            <LinkField
                                label={t.pressFile}
                                value={draft.press_release_url}
                                onChange={(value) => patch({ press_release_url: value })}
                                placeholder="https://drive.google.com/…"
                                helper={t.httpsHelp}
                            />
                            <LinkField
                                label={t.hdPhotos}
                                value={draft.hd_photos_url}
                                onChange={(value) => patch({ hd_photos_url: value })}
                                placeholder="https://drive.google.com/…"
                            />
                            <LinkField
                                label={t.rawVideo}
                                value={draft.raw_video_url}
                                onChange={(value) => patch({ raw_video_url: value })}
                                placeholder="https://drive.google.com/…"
                            />
                        </div>
                        <DocumentPicker
                            label={t.pressUpload}
                            value={draft.press_release_url || null}
                            onChange={(url) => patch({ press_release_url: url ?? "" })}
                            folder="documents"
                        />
                    </div>
                </div>
            </details>

            {/* Always in reach on a long form. Two buttons instead of a
                "published" checkbox: what happens next is the button's label. */}
            <div className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-200 bg-surface/95 px-5 py-3 backdrop-blur-md lg:left-(--admin-sidebar-w)">
                <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-end gap-2">
                    <label
                        title={t.autoTranslateHint}
                        className="mr-auto flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink-700"
                    >
                        <input
                            type="checkbox"
                            checked={fillEnglish}
                            onChange={(e) => setFillEnglish(e.target.checked)}
                            disabled={pending}
                            className="size-4 rounded border-ink-300 accent-brand-800"
                        />
                        <Sparkles className="size-4 text-brand-700" aria-hidden="true" />
                        {t.autoTranslate}
                    </label>
                    {/* Phones: three buttons wrap to two rows, and "Back to the
                        list" above already cancels. */}
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={onCancel}
                        disabled={pending}
                        className="max-sm:hidden"
                    >
                        {t.cancel}
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onSave(false, fillEnglish)}
                        disabled={pending}
                    >
                        {draft.is_published ? t.moveToDrafts : t.saveDraft}
                    </Button>
                    <Button type="button" onClick={() => onSave(true, fillEnglish)} disabled={pending}>
                        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
                        {translating
                            ? t.translating
                            : pending
                              ? t.saving
                              : draft.is_published
                                ? t.saveChanges
                                : t.publishNow}
                    </Button>
                </div>
            </div>
        </div>
    );
}
