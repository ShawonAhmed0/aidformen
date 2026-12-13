import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { ArchiveManager } from "@/components/admin/ArchiveManager";
import { getAllArchiveEntries } from "@/lib/content/archive";
import type { AdminLocale } from "@/lib/i18n/admin";
import { getAdminLocale } from "@/lib/i18n/admin-server";
import { archiveSectionPath, archiveSections, type ArchiveSection } from "@/lib/types/archive";

const copy: Record<
    AdminLocale,
    { title: string; description: string; sections: Record<ArchiveSection, string> }
> = {
    bn: {
        title: "পোস্ট: মিডিয়া সেন্টার ও গবেষণা",
        description:
            "মিডিয়া সেন্টার (নিউজ ও ইভেন্ট, প্রেস রিলিজ, মিডিয়া কভারেজ) এবং গবেষণা ও কেস স্টাডির সব পোস্ট এক জায়গায়। প্রতিটি পোস্ট কোন পাতায় দেখাবে, তা পোস্টের ফর্মেই বেছে নিন।",
        sections: { press_media: "মিডিয়া সেন্টার", news_archive: "গবেষণা ও কেস স্টাডি" },
    },
    en: {
        title: "Posts: Media Center & Research",
        description:
            "Every Media Center post (news & events, press releases, media coverage) and every Research & Case Studies post in one place. Choose which page a post appears on in its form.",
        sections: { press_media: "Media Center", news_archive: "Research & Case Studies" },
    },
};

/**
 * One admin page for both public sections. They are fed by the same
 * archive_entries table and split by content type, so a post moves between
 * them by its type alone (the section switch in the form).
 */
export async function ArchivePostsAdmin({ initialSection }: { initialSection: ArchiveSection | null }) {
    const [entries, locale] = await Promise.all([getAllArchiveEntries(), getAdminLocale()]);
    const t = copy[locale];

    return (
        <div className="mx-auto max-w-5xl space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                    <h1 className="text-2xl tracking-tight text-ink-900">{t.title}</h1>
                    <p className="mt-1.5 max-w-2xl text-sm text-ink-500">{t.description}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {archiveSections.map((section) => (
                        <Link
                            key={section}
                            href={`/${locale}/${archiveSectionPath(section)}`}
                            target="_blank"
                            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-ink-200 bg-surface px-3 text-sm font-medium text-ink-700 transition-ui hover:border-ink-300 hover:text-brand-800"
                        >
                            {t.sections[section]}
                            <ExternalLink className="size-4" aria-hidden="true" />
                        </Link>
                    ))}
                </div>
            </div>

            <ArchiveManager entries={entries} initialSection={initialSection} />
        </div>
    );
}
