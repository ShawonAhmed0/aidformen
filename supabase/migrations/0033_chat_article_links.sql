-- =============================================================================
-- Aid For Men Foundation — articles the chatbot may suggest, by problem type
-- =============================================================================
-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- Safe to re-run.
--
-- A list on the singleton chatbot_settings row, edited on /admin/chatbot:
--   [{ "category": "dowry_case", "title": "…", "title_en": "…", "path": "/news/…" }]
--
-- `category` is a chatCategories id (lib/types/chatbot.ts). `path` is a page on
-- this site with its /bn or /en prefix taken off; the chat adds the visitor's.
-- Only pages on this site are accepted, so a link the model writes can be
-- checked against this list before it is shown as a link.
--
-- The row is already public-read / admin-write (0005); the list is no more
-- private than the pages it points to.
-- =============================================================================

begin;

alter table public.chatbot_settings
  add column if not exists article_links jsonb not null default '[]'::jsonb;

-- Ten per problem type, eight types: the app enforces the per-type cap, this
-- only stops a hand-written value from bloating every chat's prompt.
alter table public.chatbot_settings
  drop constraint if exists chatbot_settings_article_links_shape;
alter table public.chatbot_settings
  add constraint chatbot_settings_article_links_shape check (
    jsonb_typeof(article_links) = 'array'
    and jsonb_array_length(article_links) <= 80
  );

commit;

-- =============================================================================
-- Verify (optional):
--   select jsonb_array_length(article_links) from public.chatbot_settings;
-- =============================================================================
