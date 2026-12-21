import "server-only";

import type { Metadata } from "next";

import { getSiteSettings } from "@/lib/content/queries";
import { getDictionary } from "@/lib/i18n/dictionary";
import { locales, pickBrand, type Locale } from "@/lib/i18n/config";
import type { SiteSettings } from "@/lib/types/content";

/** The one host search engines should know; www and previews point here. */
export const SITE_URL = "https://aidformen.com";

const ogLocale: Record<Locale, string> = { bn: "bn_BD", en: "en_US" };

/**
 * The share card used wherever a page has no photo of its own: 1200×630,
 * drawn once in a browser (a server renderer can't shape Bengali).
 */
const shareCard: Record<Locale, { url: string; alt: string }> = {
  bn: { url: "/og/aidformen-bn.png", alt: "এইড ফর মেন ফাউন্ডেশন" },
  en: { url: "/og/aidformen-en.png", alt: "Aid For Men Foundation" },
};

export async function siteName(
  lang: Locale,
  settings?: SiteSettings | null,
): Promise<string> {
  const [t, s] = await Promise.all([
    getDictionary(lang),
    settings === undefined ? getSiteSettings() : settings,
  ]);
  // pickBrand, not pick: an untranslated name would put Bengali in every
  // English title and search snippet.
  return pickBrand(lang, s?.organisation_name, s?.organisation_name_en, {
    bn: t.meta.siteName,
    en: t.meta.siteName,
  });
}

type PageSeo = {
  lang: Locale;
  /** The page's address in a given language, with the locale prefix. */
  path: (locale: Locale) => string;
  title: string;
  /** For titles that shouldn't take the layout's "… | name" ending. */
  absoluteTitle?: boolean;
  description?: string;
  image?: { url: string; alt: string } | null;
  type?: "website" | "article";
  publishedTime?: string | null;
  /**
   * The languages the page really exists in. A post with no English text
   * would show Bengali under /en, so it names only Bengali and its /en
   * address points search engines back to the Bengali one.
   */
  languages?: readonly Locale[];
};

/**
 * Everything a public page tells search engines and link previews: its own
 * canonical address, the other language as an alternate (plus x-default,
 * Bengali being the source language), and complete Open Graph and Twitter
 * cards. Complete because Next replaces, not merges, a page's openGraph:
 * a page that set only a title used to lose the site name and locale.
 */
export async function pageMetadata(seo: PageSeo): Promise<Metadata> {
  const available = seo.languages ?? locales;
  const home: Locale = available.includes(seo.lang) ? seo.lang : available[0];
  const canonical = seo.path(home);
  const name = await siteName(seo.lang);
  const image = seo.image ?? shareCard[seo.lang];

  return {
    title: seo.absoluteTitle ? { absolute: seo.title } : seo.title,
    description: seo.description,
    alternates: {
      canonical,
      languages: Object.fromEntries([
        ...available.map((locale) => [locale, seo.path(locale)]),
        ["x-default", seo.path(available[0])],
      ]),
    },
    openGraph: {
      type: seo.type ?? "website",
      url: canonical,
      siteName: name,
      locale: ogLocale[seo.lang],
      alternateLocale: available
        .filter((l) => l !== seo.lang)
        .map((l) => ogLocale[l]),
      title: seo.title,
      description: seo.description,
      images: [
        image.url === shareCard[seo.lang].url
          ? { ...image, width: 1200, height: 630 }
          : image,
      ],
      ...(seo.type === "article" && publishedDate(seo.publishedTime)
        ? { publishedTime: publishedDate(seo.publishedTime) }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      images: [image.url],
    },
  };
}

/**
 * A post's date as its publication date, once that day has come. Event
 * notices carry the upcoming event's date, which isn't when they were
 * published, and a date in the future reads as an error to search engines.
 */
export function publishedDate(iso: string | null | undefined): string | undefined {
  if (!iso) return undefined;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  return iso.slice(0, 10) <= today ? iso : undefined;
}

/**
 * JSON-LD for a `<script type="application/ld+json">`. `<` is escaped so a
 * stored "</script>" in a post title can't close the tag.
 */
export function jsonLd(data: unknown): { __html: string } {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}

export const organizationId = `${SITE_URL}/#organization`;
