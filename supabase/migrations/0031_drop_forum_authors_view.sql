-- Security fix: drop the forum's leftover public.forum_authors view.
--
-- 0008 created it as `select id, full_name, avatar_url from profiles` for the
-- forum. 0017 (retire forum) drops it, but 0017 was never applied, so the
-- view was still live: owned by postgres, without security_invoker, and with
-- Supabase's default grants to anon and authenticated. A view like that runs
-- with its owner's rights, so it skipped every RLS policy on profiles and was
-- automatically updatable: anyone holding the public anon key could read every
-- profile and insert, update (including the id) or delete profiles through it,
-- which is enough to take over an admin account or lock all staff out.
--
-- Nothing in the app reads it (the forum was removed). Dropping it without
-- CASCADE fails rather than silently taking anything else with it.
-- Safe to re-run.

drop view if exists public.forum_authors;
