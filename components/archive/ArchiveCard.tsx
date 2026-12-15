"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, ImageOff, Pin } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { editorialPlainText } from "@/lib/editorial/plain-text";
import { archiveEntryHref, type ArchiveListingItem } from "@/lib/types/archive";
import { contentTypeLabel, type ArchiveLabels } from "./labels";
import { cn } from "@/lib/utils";

/**
 * One entry linking to its stable detail URL.
 */
export function ArchiveCard({
    item,
    t,
    locale,
    priority = false,
    className,
}: {
    item: ArchiveListingItem;
    t: ArchiveLabels;
    locale: "bn" | "en";
    priority?: boolean;
    className?: string;
}) {
    return (
        <Link
            href={archiveEntryHref(locale, item)}
            className={cn(
                "group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-ink-200 bg-surface text-left shadow-xs transition-ui hover:-translate-y-0.5 hover:border-ink-300 hover:shadow-md",
                className
            )}
        >
            {/* 16:9 because nearly every cover is a 16:9 news graphic, and the
                whole image is shown (contain) so a headline printed across it
                is never cut at the sides. A blurred copy fills any gap left by
                a cover of another shape; same src and sizes, so one download. */}
            <span className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-brand-50">
                {item.cover ? (
                    <>
                        <Image
                            src={item.cover}
                            alt=""
                            fill
                            aria-hidden="true"
                            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                            className="scale-110 object-cover blur-xl"
                        />
                        <Image
                            src={item.cover}
                            alt=""
                            fill
                            priority={priority}
                            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                            className="object-contain transition-transform duration-500 ease-out-soft group-hover:scale-105"
                        />
                    </>
                ) : (
                    <ImageOff className="size-8 text-brand-600" aria-hidden="true" />
                )}

                {/* Every card looks the same whatever media the post holds: the
                    tag says what the post is, and no play button or photo count
                    sorts posts into "video" and "photo" kinds. */}
                <span className="absolute left-3 top-3">
                    <Badge tone="onDark" size="sm">
                        {contentTypeLabel(t, item.contentType)}
                    </Badge>
                </span>
            </span>

            <span className="flex flex-1 flex-col p-5">
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
                    {item.category && (
                        <span className="font-semibold text-brand-700">{item.category}</span>
                    )}
                    {item.date && (
                        <span className="inline-flex items-center gap-1">
                            <CalendarDays className="size-3.5" aria-hidden="true" />
                            {item.date}
                        </span>
                    )}
                </span>

                <span className="mt-2 font-display text-lg leading-snug text-brand-800">
                    {item.heading}
                </span>

                {item.body && (
                    <span className="mt-2 line-clamp-2 text-sm text-ink-600">
                        {editorialPlainText(item.body)}
                    </span>
                )}

                <span className="mt-auto pt-4 text-sm font-semibold text-brand-700">
                    {t.readArticle}
                </span>
            </span>
        </Link>
    );
}

/**
 * The section's pinned post, above the timeline: the same facts as a card,
 * laid out wide (photo beside the text from lg up; at tablet width the text
 * column is too narrow and the photo would stretch tall) and a larger heading,
 * so it reads as the lead story rather than one more tile.
 */
export function ArchivePinnedCard({
    item,
    t,
    locale,
}: {
    item: ArchiveListingItem;
    t: ArchiveLabels;
    locale: "bn" | "en";
}) {
    return (
        <Link
            href={archiveEntryHref(locale, item)}
            className="group grid overflow-hidden rounded-2xl border border-ink-200 bg-surface text-left shadow-sm transition-ui hover:-translate-y-0.5 hover:border-ink-300 hover:shadow-md lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
        >
            {/* Beside the text the photo fills the card's full height, so a
                long heading never leaves a bare strip under it. */}
            <span className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-brand-50 lg:aspect-auto lg:min-h-80">
                {item.cover ? (
                    <>
                        <Image
                            src={item.cover}
                            alt=""
                            fill
                            aria-hidden="true"
                            sizes="(min-width: 1024px) 58vw, 100vw"
                            className="scale-110 object-cover blur-xl"
                        />
                        <Image
                            src={item.cover}
                            alt=""
                            fill
                            priority
                            sizes="(min-width: 1024px) 58vw, 100vw"
                            className="object-contain transition-transform duration-500 ease-out-soft group-hover:scale-105"
                        />
                    </>
                ) : (
                    <ImageOff className="size-10 text-brand-600" aria-hidden="true" />
                )}
                <span className="absolute left-3 top-3">
                    <Badge tone="onDark" size="sm">
                        {contentTypeLabel(t, item.contentType)}
                    </Badge>
                </span>
            </span>

            <span className="flex flex-col p-5 sm:p-7">
                <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-brand-800 px-3 py-1 text-xs font-semibold text-white">
                    <Pin className="size-3.5" aria-hidden="true" />
                    {t.pinnedLabel}
                </span>

                <span className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
                    {item.category && (
                        <span className="font-semibold text-brand-700">{item.category}</span>
                    )}
                    {item.date && (
                        <span className="inline-flex items-center gap-1">
                            <CalendarDays className="size-3.5" aria-hidden="true" />
                            {item.date}
                        </span>
                    )}
                </span>

                <span className="mt-2 font-display text-2xl leading-snug text-brand-800 sm:text-3xl">
                    {item.heading}
                </span>

                {item.body && (
                    <span className="mt-3 line-clamp-3 text-base text-ink-600">
                        {editorialPlainText(item.body)}
                    </span>
                )}

                <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-brand-700">
                    {t.readArticle}
                    <ArrowRight
                        className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                    />
                </span>
            </span>
        </Link>
    );
}
