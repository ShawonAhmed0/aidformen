import { notFound, redirect } from "next/navigation";

import { getArchiveEntryPathByCode } from "@/lib/content/archive";
import { isLocale } from "@/lib/i18n/config";
import { ARCHIVE_SHORT_CODE_PATTERN, archiveEntryHref } from "@/lib/types/archive";

/**
 * Short share link: /bn/p/a3eb30ed → the post's full address.
 *
 * A Route Handler, not a page: a page that redirects under a loading.tsx can
 * stream a 200 with a meta refresh, which Facebook's and WhatsApp's crawlers
 * don't follow, so the link preview would come up empty. 307 rather than 308
 * because the target can move (a post switched between Media Center and
 * Research) and browsers keep a 308 forever.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lang: string; code: string }> }
) {
  const { lang, code } = await params;
  const normalized = code.toLowerCase();
  if (!isLocale(lang)) notFound();
  if (!ARCHIVE_SHORT_CODE_PATTERN.test(normalized)) redirect(`/${lang}/news`);

  // A post since unpublished or deleted: the Media Center rather than a bare
  // 404 — a Route Handler's 404 has no page, so the browser shows its own error.
  const target = await getArchiveEntryPathByCode(normalized);
  redirect(target ? archiveEntryHref(lang, target) : `/${lang}/news`);
}
