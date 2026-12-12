-- What a member typed when their profession is "Other". Kept apart from
-- `profession`, which stays one of the fixed ids so the admin filters and
-- tags keep working; saveMemberProfile clears it for any other profession.
--
-- Safe to re-run.

alter table public.members
  add column if not exists profession_other text
    check (profession_other is null or char_length(profession_other) between 1 and 80);

grant insert (profession_other) on table public.members to authenticated;
grant update (profession_other) on table public.members to authenticated;
