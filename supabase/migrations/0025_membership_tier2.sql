-- =============================================================================
-- Aid For Men Foundation — membership Tier 2
-- =============================================================================
-- 1. members.verify_token: an unguessable code printed in each ID card's QR.
--    verify_member_card() resolves it to the public card fields only. The
--    member ID itself is sequential, so looking cards up by it would publish
--    a scrapeable directory of members.
-- 2. archive_comments: comments on Media Center / Research posts by paid
--    members, hidden until an admin approves them. Members submit through
--    submit_archive_comment(); the public reads approved ones through
--    approved_archive_comments(), which returns no account ids.
-- 3. member_growth(): daily counts for the admin growth charts, aggregated in
--    the database (Dhaka days) so the API's row cap can't undercount.
--
-- Error codes P0010-P0012 are our own; P0004 is Postgres's assert_failure.
--
-- Safe to re-run.
-- =============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Card verification
-- ---------------------------------------------------------------------------

-- 64 random bits as 16 hex characters: short enough for a sparse, easily
-- scanned QR, far too many to guess.
alter table public.members
  add column if not exists verify_token text not null
    default substr(md5(gen_random_uuid()::text || clock_timestamp()::text), 1, 16);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'members_verify_token_key') then
    alter table public.members add constraint members_verify_token_key unique (verify_token);
  end if;
end $$;

-- Not in any insert/update grant, so only the default (or an admin
-- function) ever sets it. Members can read their own through RLS.

create or replace function public.verify_member_card(p_token text)
returns table (
  member_code text,
  full_name text,
  full_name_en text,
  photo_url text,
  designation text,
  designation_en text,
  district text,
  blood_group text,
  plan text,
  expires_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.member_code, m.full_name, m.full_name_en, m.photo_url, m.designation,
         m.designation_en, m.district, m.blood_group, m.plan, m.expires_at
  from public.members m
  where p_token ~ '^[0-9a-f]{16}$'
    and m.verify_token = p_token
    and m.member_code is not null;
$$;

revoke all on function public.verify_member_card(text) from public;
grant execute on function public.verify_member_card(text) to anon, authenticated;

-- A lost card: issue a new code so the old card's QR stops verifying.
create or replace function public.admin_reissue_member_card(p_member uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrators only.' using errcode = '42501';
  end if;
  update public.members
     set verify_token = substr(md5(gen_random_uuid()::text || clock_timestamp()::text), 1, 16)
   where id = p_member;
end;
$$;

revoke all on function public.admin_reissue_member_card(uuid) from public, anon;
grant execute on function public.admin_reissue_member_card(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Comments
-- ---------------------------------------------------------------------------

create table if not exists public.archive_comments (
  id           uuid primary key default gen_random_uuid(),
  entry_id     uuid not null references public.archive_entries (id) on delete cascade,
  member_id    uuid not null references public.members (id) on delete cascade,
  -- Snapshot of the member's name when they commented, so the public reader
  -- never has to open the members table.
  author_name    text not null check (char_length(author_name) between 1 and 120),
  author_name_en text check (author_name_en is null or char_length(author_name_en) <= 120),
  body         text not null check (char_length(btrim(body)) between 2 and 2000),
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewed_by  uuid references auth.users (id) on delete set null,
  reviewed_at  timestamptz,
  created_at   timestamptz not null default now()
);

create index if not exists archive_comments_entry_idx
  on public.archive_comments (entry_id, status, created_at);
create index if not exists archive_comments_status_idx
  on public.archive_comments (status, created_at desc);
create index if not exists archive_comments_member_idx
  on public.archive_comments (member_id, created_at desc);

alter table public.archive_comments enable row level security;

revoke all on public.archive_comments from anon, authenticated;
grant select, delete on public.archive_comments to authenticated;
grant update (status, reviewed_by, reviewed_at) on public.archive_comments to authenticated;

drop policy if exists archive_comments_read on public.archive_comments;
create policy archive_comments_read on public.archive_comments
  for select to authenticated
  using (member_id = auth.uid() or public.is_admin());

drop policy if exists archive_comments_moderate on public.archive_comments;
create policy archive_comments_moderate on public.archive_comments
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- A member may withdraw a comment only while it is still pending: removing
-- an approved one would need a site-wide cache refresh, which members must
-- not be able to trigger.
drop policy if exists archive_comments_delete on public.archive_comments;
create policy archive_comments_delete on public.archive_comments
  for delete to authenticated
  using (public.is_admin() or (member_id = auth.uid() and status = 'pending'));

create or replace function public.submit_archive_comment(p_entry uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_member public.members;
  v_body text := btrim(coalesce(p_body, ''));
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Not signed in.' using errcode = '42501';
  end if;

  select * into v_member from public.members where id = v_uid;
  if not found
     or not (v_member.plan = 'lifetime'
             or (v_member.plan = 'general' and v_member.expires_at > now())) then
    raise exception 'Only paid and lifetime members can comment.' using errcode = 'P0010';
  end if;

  if not exists (select 1 from public.archive_entries where id = p_entry and is_published) then
    raise exception 'Post not found.' using errcode = 'P0011';
  end if;

  if char_length(v_body) < 2 or char_length(v_body) > 2000 then
    raise exception 'Comment must be 2 to 2000 characters.' using errcode = '22023';
  end if;

  -- Spam guard: moderators see at most five waiting comments per member.
  if (select count(*) from public.archive_comments
      where member_id = v_uid and status = 'pending') >= 5 then
    raise exception 'Too many comments are waiting for approval.' using errcode = 'P0012';
  end if;

  insert into public.archive_comments (entry_id, member_id, author_name, author_name_en, body)
  values (p_entry, v_uid, v_member.full_name, nullif(btrim(v_member.full_name_en), ''), v_body)
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.submit_archive_comment(uuid, text) from public, anon;
grant execute on function public.submit_archive_comment(uuid, text) to authenticated;

-- Approved comments of one published post, oldest first. No ids of accounts.
create or replace function public.approved_archive_comments(p_entry uuid)
returns table (
  id uuid,
  author_name text,
  author_name_en text,
  body text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.author_name, c.author_name_en, c.body, c.created_at
  from public.archive_comments c
  join public.archive_entries e on e.id = c.entry_id and e.is_published
  where c.entry_id = p_entry and c.status = 'approved'
  order by c.created_at
  limit 500;
$$;

revoke all on function public.approved_archive_comments(uuid) from public;
grant execute on function public.approved_archive_comments(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Growth
-- ---------------------------------------------------------------------------

-- One row per Dhaka day that had any activity: new registrations, members
-- who got their first paid membership, and dues accepted (by review day).
create or replace function public.member_growth()
returns table (day date, registrations integer, new_paid integer, dues integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrators only.' using errcode = '42501';
  end if;

  return query
  with events as (
    select (created_at at time zone 'Asia/Dhaka')::date as d, 1 as reg, 0 as paid, 0 as amt
      from public.members
    union all
    select (joined_at at time zone 'Asia/Dhaka')::date, 0, 1, 0
      from public.members where joined_at is not null
    union all
    select (reviewed_at at time zone 'Asia/Dhaka')::date, 0, 0, amount
      from public.member_payments where status = 'approved' and reviewed_at is not null
  )
  select d, sum(reg)::integer, sum(paid)::integer, sum(amt)::integer
  from events
  group by d
  order by d;
end;
$$;

revoke all on function public.member_growth() from public, anon;
grant execute on function public.member_growth() to authenticated;

commit;
