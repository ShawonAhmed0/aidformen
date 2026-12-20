-- A free-text comment from the membership form ("Comments / remarks"): how
-- someone would like to help, in their own words. Private like the rest of
-- the row: the member and admins only, never on the card or in exports.
--
-- Safe to re-run.

alter table public.members
  add column if not exists remarks text
    check (remarks is null or char_length(remarks) between 1 and 500);

grant insert (remarks) on table public.members to authenticated;
grant update (remarks) on table public.members to authenticated;
