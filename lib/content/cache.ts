import "server-only";

import { cache } from "react";
import { unstable_cache } from "next/cache";

/**
 * Tags for the public site's cached reads. An admin save calls `updateTag`
 * with the matching tag (lib/actions/shared.ts → refreshPublicSite), so edits
 * show at once; the time-based expiry below only catches changes made outside
 * the admin, such as an upload indexed by a database trigger.
 */
export const contentTags = {
  settings: "site-settings",
  hero: "hero",
  carousel: "carousel",
  team: "team",
  videos: "videos",
  archive: "archive",
  chatbot: "chatbot-settings",
  media: "media-library",
  youtube: "youtube-uploads",
  membership: "membership-settings",
  comments: "archive-comments",
} as const;

export type ContentTag = (typeof contentTags)[keyof typeof contentTags];

/**
 * Part of every cache key. The data cache outlives a deploy, and a cached
 * function's key doesn't change when only the code it calls does — so a
 * deploy that adds a field kept serving rows without it (a 500 on the
 * homepage). Each deployment, and each dev-server start, gets its own entries.
 */
const CACHE_GENERATION =
  process.env.VERCEL_DEPLOYMENT_ID ?? process.env.VERCEL_GIT_COMMIT_SHA ?? `dev-${process.pid}`;

/**
 * Caches a public read across visitors and requests (Next's data cache), and
 * dedupes it within one render (React `cache`). The function must not touch
 * cookies or headers: use createPublicClient().
 *
 * `fn` should throw when the read fails. Only a success is stored: the error
 * is caught out here and `fallback` is returned for this request alone, so a
 * passing database or YouTube hiccup can't blank a section for the whole
 * cache lifetime.
 */
export function cachedPublic<Args extends unknown[], Result>(
  key: string,
  fn: (...args: Args) => Promise<Result>,
  tags: ContentTag[],
  fallback: Result,
  revalidateSeconds = 600
) {
  const stored = unstable_cache(fn, [key, CACHE_GENERATION], { tags, revalidate: revalidateSeconds });
  return cache(async (...args: Args): Promise<Result> => {
    try {
      return await stored(...args);
    } catch (error) {
      console.warn(`[content] ${key} failed, not cached:`, error instanceof Error ? error.message : error);
      return fallback;
    }
  });
}

/** Turns a Supabase error into a throw, so cachedPublic won't store the result. */
export function throwIf(scope: string, error: { message: string } | null) {
  if (error) throw new Error(`${scope}: ${error.message}`);
}
