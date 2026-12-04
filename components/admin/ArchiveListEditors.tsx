"use client";

import { FileText, Music2, Play, Plus, Trash2 } from "lucide-react";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { toEmbedUrl } from "@/lib/embed";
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
export type ListItemDraft = { key: string; url: string; label: string; label_en: string };

export const emptyListItem = (): ListItemDraft => ({
    key: crypto.randomUUID(),
    url: "",
    label: "",
    label_en: "",
});

export const toListDraft = (items: { url: string; label: string | null; label_en: string | null }[]) =>
    items.map((item) => ({ key: crypto.randomUUID(), url: item.url, label: item.label ?? "", label_en: item.label_en ?? "" }));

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
            title: "YouTube ভিডিও",
            hint: "প্রতিটি ভিডিও পোস্টের পাতায় আলাদা প্লেয়ারে চলবে। YouTube ও Facebook-এর লিঙ্ক পাতায় দেখানো যায়।",
            item: (n: string) => `ভিডিও ${n}`,
            link: "ভিডিওর লিঙ্ক",
            name: "ভিডিওর শিরোনাম (ঐচ্ছিক)",
            namePlaceholder: "যেমন: মানববন্ধনের ভিডিও",
            notEmbeddable: "এই লিঙ্কটি পাতায় চালানো যাবে না; দর্শকরা লিঙ্কে ক্লিক করে দেখবেন।",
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
            title: "YouTube videos",
            hint: "Each video plays in its own player on the post page. YouTube and Facebook links can be shown on the page.",
            item: (n: string) => `Video ${n}`,
            link: "Video link",
            name: "Video title (optional)",
            namePlaceholder: "e.g. Video of the human chain",
            notEmbeddable: "This link can't play on the page; visitors will open it instead.",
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

            {boxes.map((item, index) => {
                const notEmbeddable =
                    kind === "video" && item.url.trim().length > 0 && !toEmbedUrl(item.url.trim());
                return (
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
                                <LinkInput
                                    label={t.video.link}
                                    value={item.url}
                                    onChange={(url) => set(index, { url })}
                                    placeholder="https://youtube.com/watch?v=…"
                                />
                                {notEmbeddable && (
                                    <p className="text-xs font-medium text-warning">{t.video.notEmbeddable}</p>
                                )}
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
                );
            })}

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
