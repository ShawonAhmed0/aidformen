-- A pinned post per section: shown large at the top of the Media Center or
-- Research page, above the timeline.
--
-- A timestamp rather than a boolean, so moving a pinned post into the other
-- section can never collide with that section's own pin: the newest pin wins
-- on the page, and pinning through the admin unpins the rest of the section.
-- Staff already update archive_entries through can_post(), and the public
-- reads published rows with select *, so no grant or policy changes.
-- Safe to re-run.

alter table public.archive_entries
  add column if not exists pinned_at timestamptz;

comment on column public.archive_entries.pinned_at is
  'Set when staff pin the post to the top of its section; null when not pinned.';
