import { cache } from "react";

import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { cachedPublic, contentTags, throwIf } from "./cache";
import type {
  CarouselImage,
  HeroContent,
  SiteSettings,
  NewsletterSubscriber,
  TeamMember,
  Video,
} from "@/lib/types/content";

/**
 * Read side of the CMS.
 *
 * Every function here swallows errors and returns a safe empty value. The
 * public site must not 500 because a table is missing, a policy is wrong, or
 * the migration has not been run yet — callers render their fallback instead.
 * Errors are logged so problems stay visible in the server console.
 *
 * Public reads are cached across visitors (cachedPublic) and read through the
 * cookie-free client: the database is in Seoul, and a fresh query per visit
 * was most of a page's load time. Admin saves expire the matching tag. Admin
 * reads further down stay per-request, with the admin's session.
 */

function warn(scope: string, error: { message: string } | null) {
  if (error) console.warn(`[content] ${scope}: ${error.message}`);
}

export const getHeroContent = cachedPublic(
  "getHeroContent",
  async (): Promise<HeroContent | null> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("hero_content")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    throwIf("hero_content", error);
    return (data as HeroContent | null) ?? null;
  },
  [contentTags.hero],
  null
);

export const getCarouselImages = cachedPublic(
  "getCarouselImages",
  async (): Promise<CarouselImage[]> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("carousel_images")
      .select("*")
      .eq("is_published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    throwIf("carousel_images", error);
    return (data as CarouselImage[] | null) ?? [];
  },
  [contentTags.carousel],
  []
);

export const getTeamMembers = cachedPublic(
  "getTeamMembers",
  async (): Promise<TeamMember[]> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("team_members")
      .select("*")
      .eq("is_published", true)
      .order("sort_order", { ascending: true });

    throwIf("team_members", error);
    return (data as TeamMember[] | null) ?? [];
  },
  [contentTags.team],
  []
);

export const getSiteSettings = cachedPublic(
  "getSiteSettings",
  async (): Promise<SiteSettings | null> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .limit(1)
      .maybeSingle();

    throwIf("site_settings", error);
    return (data as SiteSettings | null) ?? null;
  },
  [contentTags.settings],
  null
);

export const getVideos = cachedPublic(
  "getVideos",
  async (): Promise<Video[]> => {
    const supabase = createPublicClient();

    const { data, error } = await supabase
      .from("videos")
      .select("*")
      .eq("is_published", true)
      .order("sort_order", { ascending: true });

    throwIf("videos", error);
    return (data as Video[] | null) ?? [];
  },
  [contentTags.videos],
  []
);

// ---------------------------------------------------------------------------
// Admin reads — include unpublished rows. RLS still enforces the admin check;
// these differ only in not filtering by is_published.
// ---------------------------------------------------------------------------

export const getAllCarouselImages = cache(async (): Promise<CarouselImage[]> => {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("carousel_images")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  warn("admin:carousel_images", error);
  return (data as CarouselImage[] | null) ?? [];
});

export const getAllTeamMembers = cache(async (): Promise<TeamMember[]> => {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("team_members")
    .select("*")
    .order("sort_order", { ascending: true });

  warn("admin:team_members", error);
  return (data as TeamMember[] | null) ?? [];
});

export const getAllVideos = cache(async (): Promise<Video[]> => {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("videos")
    .select("*")
    .order("sort_order", { ascending: true });

  warn("admin:videos", error);
  return (data as Video[] | null) ?? [];
});

/** Admin only: RLS lets nobody else read the list back. Newest first. */
export const getNewsletterSubscribers = cache(
  async (): Promise<NewsletterSubscriber[]> => {
      const supabase = await createClient();

      const { data, error } = await supabase
        .from("newsletter_subscribers")
        .select("id, email, created_at")
        .order("created_at", { ascending: false });

      warn("admin:newsletter", error);
      return (data as NewsletterSubscriber[] | null) ?? [];
    }
  );

/**
 * Fresh reads for the admin editors, with the admin's session. An editor
 * loading the shared cache could show a value a moment old, and saving that
 * form would quietly write the old value back.
 */
export async function getHeroContentFresh(): Promise<HeroContent | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("hero_content")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  warn("admin:hero_content", error);
  return (data as HeroContent | null) ?? null;
}

export async function getSiteSettingsFresh(): Promise<SiteSettings | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("site_settings").select("*").limit(1).maybeSingle();
  warn("admin:site_settings", error);
  return (data as SiteSettings | null) ?? null;
}
