import type { MetadataRoute } from "next";

import { getArchiveEntries } from "@/lib/content/archive";
import { locales, type Locale } from "@/lib/i18n/config";
import { SITE_URL } from "@/lib/seo";
import {
  archiveEntryHref,
  archiveLanguages,
  resolveArchiveEntry,
} from "@/lib/types/archive";
import { memberPlans } from "@/lib/types/members";

// Rebuilt hourly so a new post reaches search engines without a deploy; an
// admin save refreshes the pages, not this list.
export const revalidate = 3600;

/**
 * Pages worth finding in search, without the locale prefix. Join, login,
 * account and card-check pages are left out: they are noindex or private.
 */
const pages = [
  "",
  "/about",
  "/news",
  "/research",
  "/media-archive",
  "/team",
  "/contact",
  "/membership",
  ...memberPlans.map((plan) => `/membership/${plan}`),
];

/**
 * One entry per language the page exists in, each naming the others (and
 * Bengali, the source language, as x-default) as alternates.
 */
function bilingual(
  path: (locale: Locale) => string,
  available: readonly Locale[] = locales,
): MetadataRoute.Sitemap {
  const languages = Object.fromEntries([
    ...available.map((locale) => [locale, SITE_URL + path(locale)]),
    ["x-default", SITE_URL + path(available[0])],
  ]);
  return available.map((locale) => ({
    url: SITE_URL + path(locale),
    alternates: { languages },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await getArchiveEntries();
  return [
    ...pages.flatMap((page) => bilingual((locale) => `/${locale}${page}`)),
    // Through resolveArchiveEntry, so the section (decided by the content
    // type) and the slug match the address the post page calls canonical.
    // A post with no English is listed under /bn only.
    ...entries.flatMap((entry) => {
      const item = resolveArchiveEntry("bn", entry);
      return bilingual(
        (locale) => archiveEntryHref(locale, item),
        archiveLanguages(entry),
      );
    }),
  ];
}
