-- Member CRM, stage 1: a member's profession, chosen from a list in the app
-- (lib/types/members.ts → professions).
--
-- Checked by shape only, like district, so the list can change without a
-- migration. The interests column is reused for the client's "interested
-- role" list; it was a placeholder and no member had filled it in, so the
-- ids change in the app with nothing to migrate.
--
-- Safe to re-run.

alter table public.members
  add column if not exists profession text
    check (profession is null or profession ~ '^[a-z_]{1,40}$');

create index if not exists members_profession_idx on public.members (profession);

-- Members write their own profession like any other profile field.
-- Column grants are additive, so the 0024 list stays as it is.
grant insert (profession) on table public.members to authenticated;
grant update (profession) on table public.members to authenticated;
