import { ArchivePostsAdmin } from "@/components/admin/ArchivePostsAdmin";
import type { ArchiveSection } from "@/lib/types/archive";

// ?section= opens the list on one section; the old /admin/research links
// arrive as ?section=research.
const sectionParam: Record<string, ArchiveSection> = {
    media: "press_media",
    press_media: "press_media",
    research: "news_archive",
    news_archive: "news_archive",
};

/** Media Center and Research & Case Studies posts, in one list. */
export default async function AdminPostsPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const { section } = await searchParams;
    return <ArchivePostsAdmin initialSection={typeof section === "string" ? (sectionParam[section] ?? null) : null} />;
}
