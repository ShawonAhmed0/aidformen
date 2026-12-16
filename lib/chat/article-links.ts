import type { Locale } from "@/lib/i18n/config";
import {
  chatCategories,
  isChatCategory,
  type ChatArticleLink,
} from "@/lib/types/chatbot";

/**
 * Articles the chat may suggest, by problem type (migration 0033).
 *
 * Only pages on this site are accepted. That is what makes a link in a reply
 * safe to show: the model writes `[title](/bn/news/…)`, and ChatMarkdown makes
 * it clickable only when the path is one of these. An invented path, another
 * host or a `javascript:` URL stays plain text.
 *
 * Pure functions, no server imports: the admin editor and the chat bubble use
 * them in the browser.
 */

export const ARTICLE_LINKS_PER_CATEGORY = 10;
export const ARTICLE_TITLE_MAX = 160;

const bnNumber = (n: number) => n.toLocaleString("bn-BD");

const OWN_HOSTS = new Set(["aidformen.com", "www.aidformen.com"]);
const BARE_HOST = /^(www\.)?aidformen\.com(\/|$)/i;
// Signed-in or machine pages: never somewhere to send a visitor.
const NOT_ARTICLES = /^\/(admin|dashboard|api)(\/|$)/;

function decoded(value: string) {
  try {
    const out = decodeURI(value);
    // Whitespace or brackets would break the [title](path) form the model
    // copies, so such a path keeps its encoding.
    return /[\s()[\]]/.test(out) ? value : out;
  } catch {
    return value;
  }
}

/**
 * The locale-less site path for a pasted address or path, or null when it is
 * not a page on this site. "https://www.aidformen.com/bn/news/x/",
 * "aidformen.com/en/news/x" and "/bn/news/x" all give "/news/x". The query
 * is kept (a filtered list is a fair thing to link); the #fragment is not.
 */
export function siteArticlePath(input: string): string | null {
  let value = input.trim();
  if (!value || value.startsWith("//")) return null;
  if (BARE_HOST.test(value)) value = `https://${value}`;
  else if (!value.startsWith("/") && !/^https?:\/\//i.test(value)) return null;

  let url: URL;
  try {
    url = new URL(value, "https://aidformen.com");
  } catch {
    return null;
  }
  if (!OWN_HOSTS.has(url.hostname.toLowerCase())) return null;

  let path = decoded(url.pathname).replace(/^\/(bn|en)(?=\/|$)/, "");
  path = path.replace(/\/+$/, "") || "/";
  if (NOT_ARTICLES.test(path)) return null;

  return path + decoded(url.search);
}

/** The path a visitor on `locale` opens: "/news/x" → "/bn/news/x". */
export function localizedArticlePath(path: string, locale: Locale) {
  return path === "/" || path.startsWith("/?")
    ? `/${locale}${path.slice(1)}`
    : `/${locale}${path}`;
}

/**
 * The stored list, shape-checked. Anything malformed is dropped rather than
 * trusted, and a row cached before migration 0033 reads as no links.
 */
export function readArticleLinks(value: unknown): ChatArticleLink[] {
  if (!Array.isArray(value)) return [];

  const links: ChatArticleLink[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Record<string, unknown>;
    if (!isChatCategory(item.category)) continue;
    if (typeof item.title !== "string" || !item.title.trim()) continue;
    const path = typeof item.path === "string" ? siteArticlePath(item.path) : null;
    if (!path) continue;

    links.push({
      category: item.category,
      title: item.title.trim(),
      title_en:
        typeof item.title_en === "string" && item.title_en.trim()
          ? item.title_en.trim()
          : null,
      path,
    });
  }
  return links;
}

export type ArticleLinkDraft = {
  category: string;
  title: string;
  title_en: string;
  url: string;
};

/**
 * Validates the editor's rows for saving. Wholly blank rows are dropped;
 * errors are Bengali, like every admin action error.
 */
export function parseArticleLinks(
  drafts: unknown
): { ok: true; links: ChatArticleLink[] } | { ok: false; error: string } {
  if (!Array.isArray(drafts)) return { ok: false, error: "আর্টিকেল লিঙ্কগুলো পড়া যায়নি।" };

  const links: ChatArticleLink[] = [];
  const seen = new Set<string>();
  const perCategory = new Map<string, number>();

  for (const raw of drafts as Partial<ArticleLinkDraft>[]) {
    const title = typeof raw?.title === "string" ? raw.title.trim() : "";
    const titleEn = typeof raw?.title_en === "string" ? raw.title_en.trim() : "";
    const url = typeof raw?.url === "string" ? raw.url.trim() : "";
    if (!title && !titleEn && !url) continue;

    if (!isChatCategory(raw?.category)) {
      return { ok: false, error: "আর্টিকেল লিঙ্কের সমস্যার ধরনটি চেনা যায়নি।" };
    }
    const label = chatCategories.find((c) => c.id === raw.category)!.bn;

    if (!title) return { ok: false, error: `“${label}” — প্রতিটি লিঙ্কের বাংলা শিরোনাম লিখুন।` };
    if (title.length > ARTICLE_TITLE_MAX || titleEn.length > ARTICLE_TITLE_MAX) {
      return {
        ok: false,
        error: `“${title.slice(0, 40)}” — শিরোনাম সর্বোচ্চ ${bnNumber(ARTICLE_TITLE_MAX)} অক্ষরের হতে পারে।`,
      };
    }
    if (!url) return { ok: false, error: `“${title.slice(0, 40)}” — লিঙ্কটি দিন।` };

    const path = siteArticlePath(url);
    if (!path) {
      return {
        ok: false,
        error: `“${title.slice(0, 40)}” — লিঙ্কটি এই ওয়েবসাইটের একটি পাতা হতে হবে, যেমন https://aidformen.com/bn/news/…`,
      };
    }

    const key = `${raw.category}|${path}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const count = (perCategory.get(raw.category) ?? 0) + 1;
    if (count > ARTICLE_LINKS_PER_CATEGORY) {
      return {
        ok: false,
        error: `“${label}” — একটি ধরনে সর্বোচ্চ ${bnNumber(ARTICLE_LINKS_PER_CATEGORY)}টি লিঙ্ক রাখা যায়।`,
      };
    }
    perCategory.set(raw.category, count);

    links.push({ category: raw.category, title, title_en: titleEn || null, path });
  }

  return { ok: true, links };
}
