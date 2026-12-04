-- =============================================================================
-- Aid For Men Foundation — several PDFs, videos and audios per post
-- =============================================================================
-- Each list is ordered and holds { url, label, label_en }:
--   pdfs    uploaded PDF documents, shown as a list on the post page
--   videos  YouTube / Facebook links, each embedded on the post page
--   audios  uploaded audio files or links, each in its own player
--
-- video_url and audio_url stay and are written from the first video / audio,
-- so the post kind, the cards and code deployed before this keep working.
-- Each post's existing video and audio become the first item of its list.
--
-- Safe to re-run.
-- =============================================================================

begin;

alter table public.archive_entries
  add column if not exists pdfs   jsonb not null default '[]'::jsonb,
  add column if not exists videos jsonb not null default '[]'::jsonb,
  add column if not exists audios jsonb not null default '[]'::jsonb;

alter table public.archive_entries
  drop constraint if exists archive_entries_pdfs_list,
  drop constraint if exists archive_entries_videos_list,
  drop constraint if exists archive_entries_audios_list;

alter table public.archive_entries
  add constraint archive_entries_pdfs_list
    check (jsonb_typeof(pdfs) = 'array' and jsonb_array_length(pdfs) <= 20),
  add constraint archive_entries_videos_list
    check (jsonb_typeof(videos) = 'array' and jsonb_array_length(videos) <= 20),
  add constraint archive_entries_audios_list
    check (jsonb_typeof(audios) = 'array' and jsonb_array_length(audios) <= 20);

update public.archive_entries
set videos = jsonb_build_array(jsonb_build_object('url', video_url))
where videos = '[]'::jsonb and video_url is not null and video_url <> '';

update public.archive_entries
set audios = jsonb_build_array(jsonb_build_object('url', audio_url))
where audios = '[]'::jsonb and audio_url is not null and audio_url <> '';

commit;

notify pgrst, 'reload schema';
