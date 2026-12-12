-- One member per mobile number.
--
-- 1. A unique index on members.phone. The column is already pinned to the
--    canonical 01XXXXXXXXX shape (0024), so "+880 1712…" and "01712…" can't
--    both get in as different strings.
-- 2. member_phone_taken(): lets the join form refuse a number BEFORE it
--    creates the login, so a duplicate never leaves an account with no
--    profile. It reveals whether a number belongs to a member, so only the
--    service role may call it, from a server action that rate-limits by IP.
--
-- Email needs nothing here: Supabase Auth already refuses a second account
-- for the same address.
--
-- Safe to re-run.

create unique index if not exists members_phone_unique on public.members (phone);

create or replace function public.member_phone_taken(p_phone text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.members where phone = p_phone);
$$;

revoke all on function public.member_phone_taken(text) from public, anon, authenticated;
grant execute on function public.member_phone_taken(text) to service_role;
