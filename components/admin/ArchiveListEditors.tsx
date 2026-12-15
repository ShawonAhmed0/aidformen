"use client";

import { useState } from "react";
import {
    FileText,
    Music2,
    Play,
    Plus,
    RectangleHorizontal,
    RectangleVertical,
    Trash2,
} from "lucide-react";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toEmbedUrl, videoPlatform, type VideoPlatform } from "@/lib/embed";
import { MAX_ARCHIVE_LIST_ITEMS } from "@/lib/types/archive";
import { cn } from "@/lib/utils";
import { useAdminLocale } from "./AdminLocale";
import { BilingualField } from "./BilingualField";
import { DocumentPicker } from "./DocumentPicker";
import { MediaField } from "./MediaField";

/**
 * One PDF, video or audio in the post form. `key` is only for React — it keeps
 * each box's upload state with its own item when an earlier box is removed —
 * and is never saved.
 */
export type ListItemDraft = {
    key: string;
    url: string;
    label: string;
    label_en: string;
    /** Videos only: framed upright (9:16) on the post page. */
    vertical: boolean;
};

export const emptyListItem = (): ListItemDraft => ({
    key: crypto.randomUUID(),
    url: "",
    label: "",
    label_en: "",
    vertical: false,
});

export const toListDraft = (
    items: { url: string; label: string | null; label_en: string | null; vertical?: boolean }[]
) =>
    items.map((item) => ({
        key: crypto.randomUUID(),
        url: item.url,
        label: item.label ?? "",
        label_en: item.label_en ?? "",
        vertical: item.vertical === true,
    }));

const copy = {
    bn: {
        remove: "সরান",
        pdf: {
            title: "PDF ফাইল",
            hint: "প্রেস বিজ্ঞপ্তি, প্রতিবেদন বা নথির PDF। প্রতিটি পোস্টের পাতায় তালিকা হিসেবে দেখাবে।",
            item: (n: string) => `PDF ${n}`,
            file: "PDF ফাইল",
            name: "PDF-এর নাম",
            namePlaceholder: "যেমন: প্রেস বিজ্ঞপ্তি",
            add: "আরেকটি PDF যোগ করুন",
        },
        video: {
            title: "ভিডিও (YouTube বা Facebook)",
            hint: "প্রতিটি ভিডিও পোস্টের পাতায় আলাদা প্লেয়ারে চলবে। ভিডিওটি কোথায় আছে বেছে নিন, তারপর লিঙ্ক দিন।",
            item: (n: string) => `ভিডিও ${n}`,
            link: "ভিডিওর লিঙ্ক",
            platform: "ভিডিওটি কোথায়",
            help: {
                youtube: "YouTube ভিডিও বা Shorts-এর লিঙ্ক, যেমন youtube.com/watch?v=… বা youtu.be/…",
                facebook: "Facebook ভিডিও বা রিলের লিঙ্ক, যেমন facebook.com/reel/…। ভিডিওটি পাবলিক হতে হবে, নইলে পাতায় চলবে না।",
            },
            placeholder: { youtube: "https://www.youtube.com/watch?v=…", facebook: "https://www.facebook.com/reel/…" },
            name: "ভিডিওর শিরোনাম (ঐচ্ছিক)",
            namePlaceholder: "যেমন: মানববন্ধনের ভিডিও",
            notEmbeddable: "এই লিঙ্কটি পাতায় চালানো যাবে না; দর্শকরা লিঙ্কে ক্লিক করে দেখবেন।",
            shape: "ভিডিওর আকার",
            wide: "চওড়া (১৬:৯)",
            upright: "খাড়া (রিল)",
            shapeHelp: "ফোন খাড়া করে তোলা ভিডিও (বেশিরভাগ রিল) হলে “খাড়া” বেছে নিন। সব রিল খাড়া নয়; নিশ্চিত না হলে “চওড়া” রাখুন, তাতে পুরো ভিডিওই দেখা যায়।",
            mismatch: { youtube: "এটি YouTube-এর লিঙ্ক নয়। YouTube-এর লিঙ্ক দিন, অথবা ওপরের তালিকা থেকে Facebook বেছে নিন।", facebook: "এটি Facebook-এর লিঙ্ক নয়। Facebook-এর লিঙ্ক দিন, অথবা ওপরের তালিকা থেকে YouTube বেছে নিন।" },
            add: "আরেকটি ভিডিও যোগ করুন",
        },
        audio: {
            title: "অডিও",
            hint: "প্রতিটি অডিও পোস্টের পাতায় আলাদা প্লেয়ারে চলবে। ফাইল আপলোড করুন অথবা লিঙ্ক দিন।",
            item: (n: string) => `অডিও ${n}`,
            upload: "অডিও ফাইল",
            uploadHelp: "MP3, M4A, OGG বা WAV · সর্বোচ্চ ২৫ MB",
            link: "অথবা অডিওর লিঙ্ক",
            name: "অডিওর নাম (ঐচ্ছিক)",
            namePlaceholder: "যেমন: সাক্ষাৎকারের রেকর্ডিং",
            add: "আরেকটি অডিও যোগ করুন",
        },
    },
    en: {
        remove: "Remove",
        pdf: {
            title: "PDF files",
            hint: "Press releases, reports or documents as PDF. Each is listed on the post page.",
            item: (n: string) => `PDF ${n}`,
            file: "PDF file",
            name: "PDF name",
            namePlaceholder: "e.g. Press release",
            add: "Add another PDF",
        },
        video: {
            title: "Videos (YouTube or Facebook)",
            hint: "Each video plays in its own player on the post page. Choose where the video is, then paste its link.",
            item: (n: string) => `Video ${n}`,
            link: "Video link",
            platform: "Where the video is",
            help: {
                youtube: "A YouTube video or Shorts link, e.g. youtube.com/watch?v=… or youtu.be/…",
                facebook: "A Facebook video or reel link, e.g. facebook.com/reel/…. The video must be public, or it won't play on the page.",
            },
            placeholder: { youtube: "https://www.youtube.com/watch?v=…", facebook: "https://www.facebook.com/reel/…" },
            name: "Video title (optional)",
            namePlaceholder: "e.g. Video of the human chain",
            notEmbeddable: "This link can't play on the page; visitors will open it instead.",
            shape: "Video shape",
            wide: "Wide (16:9)",
            upright: "Upright (reel)",
            shapeHelp: "Choose Upright for a video filmed on a phone held upright (most reels). Not every reel is upright; if unsure, keep Wide, which always shows the whole video.",
            mismatch: { youtube: "This isn't a YouTube link. Paste a YouTube link, or choose Facebook in the menu.", facebook: "This isn't a Facebook link. Paste a Facebook link, or choose YouTube in the menu." },
            add: "Add another video",
        },
        audio: {
            title: "Audio",
            hint: "Each recording plays in its own player on the post page. Upload a file or paste a link.",
            item: (n: string) => `Audio ${n}`,
            upload: "Audio file",
            uploadHelp: "MP3, M4A, OGG or WAV · up to 25 MB",
            link: "Or a link to the audio",
            name: "Audio name (optional)",
            namePlaceholder: "e.g. Interview recording",
            add: "Add another audio",
        },
    },
};

type Kind = "pdf" | "video" | "audio";
const icons = { pdf: FileText, video: Play, audio: Music2 };

function LinkInput({
    label,
    value,
    onChange,
    placeholder,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
}) {
    return (
        <Field label={label}>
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

/**
 * The site menu and the link box side by side. The menu is not stored: the
 * link says which site it is, so a saved post opens on the right one, and
 * pasting a link from the other site moves the menu to it. Switching the menu
 * never touches the link (a saved video must not vanish on a stray click); a
 * note says when the two disagree.
 */
function VideoLinkField({
    value,
    onChange,
    t,
}: {
    value: string;
    onChange: (value: string) => void;
    t: (typeof copy)["en"]["video"];
}) {
    const [platform, setPlatform] = useState<VideoPlatform>(() => videoPlatform(value.trim()) ?? "youtube");
    const linked = videoPlatform(value.trim());
    const notEmbeddable = value.trim().length > 0 && !toEmbedUrl(value.trim());

    return (
        <div className="space-y-2">
            <Field label={t.link} helper={t.help[platform]}>
                {(props) => (
                    // Side by side from sm up; stacked on a phone, where beside
                    // the menu the link box would be ~150px wide.
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <select
                            aria-label={t.platform}
                            value={platform}
                            onChange={(event) => setPlatform(event.target.value as VideoPlatform)}
                            className="h-11 w-full shrink-0 rounded-lg sm:w-34 border border-input bg-surface px-3 text-base text-foreground transition-ui outline-none hover:border-ink-400 focus:border-brand-600"
                        >
                            <option value="youtube">YouTube</option>
                            <option value="facebook">Facebook</option>
                        </select>
                        <Input
                            {...props}
                            type="url"
                            inputMode="url"
                            value={value}
                            onChange={(event) => {
                                const pasted = videoPlatform(event.target.value.trim());
                                if (pasted) setPlatform(pasted);
                                onChange(event.target.value);
                            }}
                            placeholder={t.placeholder[platform]}
                            autoCapitalize="none"
                            spellCheck={false}
                        />
                    </div>
                )}
            </Field>
            {linked && linked !== platform ? (
                <p className="text-xs font-medium text-warning">{t.mismatch[platform]}</p>
            ) : (
                notEmbeddable && <p className="text-xs font-medium text-warning">{t.notEmbeddable}</p>
            )}
        </div>
    );
}

/**
 * Wide or upright. A link can't say which: a Facebook "reel" may be a 16:9
 * clip (four of the first nine stored were), and an upright frame would shrink
 * one of those to a strip between black bars. So the editor says, and wide is
 * the default because it shows any video whole.
 */
function VideoShapeField({
    vertical,
    onChange,
    t,
}: {
    vertical: boolean;
    onChange: (vertical: boolean) => void;
    t: (typeof copy)["en"]["video"];
}) {
    const options = [
        { value: false, label: t.wide, Icon: RectangleHorizontal },
        { value: true, label: t.upright, Icon: RectangleVertical },
    ];
    return (
        <fieldset>
            <legend className="text-sm font-medium text-ink-900">{t.shape}</legend>
            <div className="mt-1.5 inline-flex gap-1 rounded-xl bg-surface-sunken p-1 ring-1 ring-ink-200/70">
                {options.map(({ value, label, Icon }) => (
                    <button
                        key={String(value)}
                        type="button"
                        aria-pressed={vertical === value}
                        onClick={() => onChange(value)}
                        className={cn(
                            "inline-flex min-h-11 items-center gap-2 rounded-lg px-3.5 text-sm font-semibold transition-ui",
                            vertical === value
                                ? "bg-surface text-brand-900 shadow-sm ring-1 ring-ink-200"
                                : "text-ink-600 hover:text-brand-800"
                        )}
                    >
                        <Icon className="size-4" aria-hidden="true" />
                        {label}
                    </button>
                ))}
            </div>
            <p className="mt-1.5 text-xs text-ink-500">{t.shapeHelp}</p>
        </fieldset>
    );
}

/**
 * A list edited box by box, like the post's original sources: a "+" adds an
 * empty box, each box can be removed once there is more than one, and the
 * order on screen is the order on the post page.
 */
export function ArchiveListEditor({
    kind,
    items,
    onChange,
}: {
    kind: Kind;
    items: ListItemDraft[];
    onChange: (items: ListItemDraft[]) => void;
}) {
    const locale = useAdminLocale();
    const t = copy[locale];
    const k = t[kind];
    const Icon = icons[kind];
    const number = (n: number) => n.toLocaleString(locale === "en" ? "en-GB" : "bn-BD");
    // Always at least one box to type into. Its key must hold still across
    // renders, so an empty list gets one fixed placeholder key.
    const boxes = items.length ? items : [{ ...emptyListItem(), key: `${kind}-first` }];
    const set = (index: number, changes: Partial<ListItemDraft>) =>
        onChange(boxes.map((item, i) => (i === index ? { ...item, ...changes } : item)));

    return (
        <div className="space-y-4">
            <div>
                <h4 className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                    <Icon className="size-4 text-brand-700" aria-hidden="true" />
                    {k.title}
                </h4>
                <p className="mt-1 text-sm text-ink-500">{k.hint}</p>
            </div>

            {boxes.map((item, index) => (
                <div
                    key={item.key}
                    className={cn("space-y-4", boxes.length > 1 && "rounded-xl border border-ink-200 p-4")}
                >
                    {boxes.length > 1 && (
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-sm font-semibold text-ink-800">{k.item(number(index + 1))}</span>
                            <button
                                type="button"
                                onClick={() => onChange(boxes.filter((_, i) => i !== index))}
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-danger transition-ui hover:bg-danger-soft"
                            >
                                <Trash2 className="size-4" aria-hidden="true" />
                                {t.remove}
                            </button>
                        </div>
                    )}

                    {kind === "pdf" && (
                        <DocumentPicker
                            label={t.pdf.file}
                            value={item.url || null}
                            onChange={(url) => set(index, { url: url ?? "" })}
                            folder="documents"
                            pdfOnly
                        />
                    )}

                    {kind === "video" && (
                        <>
                            <VideoLinkField value={item.url} onChange={(url) => set(index, { url })} t={t.video} />
                            <VideoShapeField
                                vertical={item.vertical}
                                onChange={(vertical) => set(index, { vertical })}
                                t={t.video}
                            />
                        </>
                    )}

                    {kind === "audio" && (
                        <>
                            <MediaField
                                label={t.audio.upload}
                                accept="audio"
                                folder="audio"
                                // Only our own uploads show in the player box;
                                // a pasted link stays in the field below.
                                value={item.url.includes("/storage/v1/object/public/media/audio/") ? item.url : null}
                                onChange={(url) => set(index, { url: url ?? "" })}
                                helper={t.audio.uploadHelp}
                            />
                            <LinkInput
                                label={t.audio.link}
                                value={item.url}
                                onChange={(url) => set(index, { url })}
                                placeholder="https://…/audio.mp3"
                            />
                        </>
                    )}

                    <BilingualField
                        label={k.name}
                        value={item.label}
                        onChange={(label) => set(index, { label })}
                        valueEn={item.label_en}
                        onChangeEn={(label_en) => set(index, { label_en })}
                        placeholder={k.namePlaceholder}
                    />
                </div>
            ))}

            {boxes.length < MAX_ARCHIVE_LIST_ITEMS && (
                <button
                    type="button"
                    onClick={() => onChange([...boxes, emptyListItem()])}
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-dashed border-ink-300 px-4 text-sm font-medium text-ink-700 transition-ui hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800"
                >
                    <Plus className="size-4" aria-hidden="true" />
                    {k.add}
                </button>
            )}
        </div>
    );
}
