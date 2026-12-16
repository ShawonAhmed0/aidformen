"use client";

import { useState } from "react";
import { ChevronDown, ExternalLink, Plus, Trash2 } from "lucide-react";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { BilingualField } from "./BilingualField";
import { useAdminLocale } from "./AdminLocale";
import {
    ARTICLE_LINKS_PER_CATEGORY,
    localizedArticlePath,
    siteArticlePath,
    type ArticleLinkDraft,
} from "@/lib/chat/article-links";
import { chatCategories, type ChatArticleLink } from "@/lib/types/chatbot";
import { cn } from "@/lib/utils";

const copy = {
    bn: {
        count: (n: string) => `${n}টি লিঙ্ক`,
        none: "কোনো লিঙ্ক নেই",
        item: (n: string) => `লিঙ্ক ${n}`,
        title: "শিরোনাম",
        titlePlaceholder: "যেমন: মিথ্যা যৌতুক মামলায় কী করবেন",
        link: "লিঙ্ক",
        linkHelper: "এই ওয়েবসাইটের যেকোনো পাতা — পোস্ট খুলে ঠিকানাটি কপি করে এখানে দিন।",
        linkInvalid:
            "শুধু এই ওয়েবসাইটের (aidformen.com) পাতা দেওয়া যায়, যেমন https://aidformen.com/bn/news/…",
        open: "পাতাটি খুলে দেখুন",
        remove: "মুছুন",
        add: "লিঙ্ক যোগ করুন",
        full: (n: string) => `একটি ধরনে সর্বোচ্চ ${n}টি লিঙ্ক।`,
    },
    en: {
        count: (n: string) => `${n} ${n === "1" ? "link" : "links"}`,
        none: "No links",
        item: (n: string) => `Link ${n}`,
        title: "Title",
        titlePlaceholder: "e.g. What to do about a false dowry case",
        link: "Link",
        linkHelper: "Any page on this website — open the post and paste its address here.",
        linkInvalid:
            "Only pages on this website (aidformen.com) can be added, e.g. https://aidformen.com/en/news/…",
        open: "Open the page",
        remove: "Remove",
        add: "Add link",
        full: (n: string) => `At most ${n} links per problem type.`,
    },
};

export type ArticleLinkRow = ArticleLinkDraft & { key: string };

let nextKey = 0;
const newKey = () => `article-${++nextKey}`;

/** Stored links as editor rows; the link box shows the path the admin can open. */
export function articleLinkRows(links: ChatArticleLink[]): ArticleLinkRow[] {
    return links.map((link) => ({
        key: newKey(),
        category: link.category,
        title: link.title,
        title_en: link.title_en ?? "",
        url: `https://aidformen.com${localizedArticlePath(link.path, "bn")}`,
    }));
}

/**
 * The articles the chat may suggest, one fold per problem type. The model
 * picks from these by the visitor's problem; it never sees anything else to
 * link to, and the bubble makes only these clickable.
 */
export function ChatArticleLinksField({
    rows,
    onChange,
}: {
    rows: ArticleLinkRow[];
    onChange: (rows: ArticleLinkRow[]) => void;
}) {
    const locale = useAdminLocale();
    const t = copy[locale];
    const number = (n: number) => n.toLocaleString(locale === "en" ? "en-GB" : "bn-BD");
    // Types that had links when the page loaded start open. Fixed after that:
    // a changing `open` prop would fold a type shut while someone edits it.
    const [openAtStart] = useState(() => new Set(rows.map((row) => row.category)));

    const update = (key: string, changes: Partial<ArticleLinkRow>) =>
        onChange(rows.map((row) => (row.key === key ? { ...row, ...changes } : row)));

    return (
        <div className="divide-y divide-ink-200 rounded-xl border border-ink-200">
            {chatCategories.map((category) => {
                const items = rows.filter((row) => row.category === category.id);
                const filled = items.filter((row) => row.title.trim() || row.url.trim()).length;

                return (
                    // Folded so eight types fit on one screen.
                    <details key={category.id} open={openAtStart.has(category.id)} className="group">
                        <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 px-4 py-2 text-sm [&::-webkit-details-marker]:hidden">
                            <span className="font-semibold text-ink-900">{category[locale]}</span>
                            <span className="flex shrink-0 items-center gap-2">
                                <span
                                    className={cn(
                                        "rounded-full px-2.5 py-0.5 text-xs font-medium",
                                        filled
                                            ? "bg-brand-50 text-brand-800 ring-1 ring-brand-200"
                                            : "text-ink-500"
                                    )}
                                >
                                    {filled ? t.count(number(filled)) : t.none}
                                </span>
                                <ChevronDown
                                    className="size-4 text-ink-500 transition-ui group-open:rotate-180"
                                    aria-hidden="true"
                                />
                            </span>
                        </summary>

                        <div className="space-y-4 px-4 pt-1 pb-4">
                            {items.map((row, index) => {
                                const path = row.url.trim() ? siteArticlePath(row.url) : null;
                                const invalid = Boolean(row.url.trim()) && !path;

                                return (
                                    <div key={row.key} className="space-y-4 rounded-xl border border-ink-200 p-4">
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="text-sm font-semibold text-ink-800">
                                                {t.item(number(index + 1))}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => onChange(rows.filter((r) => r.key !== row.key))}
                                                className="inline-flex h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-danger transition-ui hover:bg-danger-soft"
                                            >
                                                <Trash2 className="size-4" aria-hidden="true" />
                                                {t.remove}
                                            </button>
                                        </div>

                                        <BilingualField
                                            label={t.title}
                                            required
                                            value={row.title}
                                            onChange={(title) => update(row.key, { title })}
                                            valueEn={row.title_en}
                                            onChangeEn={(title_en) => update(row.key, { title_en })}
                                            placeholder={t.titlePlaceholder}
                                        />

                                        <div>
                                            <Field
                                                label={t.link}
                                                required
                                                helper={t.linkHelper}
                                                error={invalid ? t.linkInvalid : null}
                                            >
                                                {(props) => (
                                                    <Input
                                                        {...props}
                                                        // Text, not type="url": the browser would refuse
                                                        // "aidformen.com/…" or a bare path on submit,
                                                        // which siteArticlePath accepts.
                                                        type="text"
                                                        inputMode="url"
                                                        autoComplete="off"
                                                        spellCheck={false}
                                                        dir="ltr"
                                                        value={row.url}
                                                        onChange={(e) => update(row.key, { url: e.target.value })}
                                                        placeholder="https://aidformen.com/bn/news/…"
                                                    />
                                                )}
                                            </Field>
                                            {path && (
                                                <a
                                                    href={localizedArticlePath(path, "bn")}
                                                    target="_blank"
                                                    rel="noopener"
                                                    className="mt-1.5 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-brand-800 underline-offset-2 hover:underline"
                                                >
                                                    <ExternalLink className="size-4" aria-hidden="true" />
                                                    {t.open}
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}

                            {items.length < ARTICLE_LINKS_PER_CATEGORY ? (
                                <button
                                    type="button"
                                    onClick={() =>
                                        onChange([
                                            ...rows,
                                            { key: newKey(), category: category.id, title: "", title_en: "", url: "" },
                                        ])
                                    }
                                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-dashed border-ink-300 px-4 text-sm font-medium text-ink-700 transition-ui hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800"
                                >
                                    <Plus className="size-4" aria-hidden="true" />
                                    {t.add}
                                </button>
                            ) : (
                                <p className="text-sm text-ink-500">{t.full(number(ARTICLE_LINKS_PER_CATEGORY))}</p>
                            )}
                        </div>
                    </details>
                );
            })}
        </div>
    );
}
