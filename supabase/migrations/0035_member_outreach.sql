-- =============================================================================
-- Aid For Men Foundation — collections, re-contact and a change log
-- =============================================================================
-- 1. members.do_not_contact: asked to be left alone. Left out of every
--    re-contact list. Members may set it for themselves too.
-- 2. member_contacts: every call and message an admin logs, what came of it
--    and when to follow up. Nothing here is sent by the site: it records what
--    a person did.
-- 3. member_segments: a named set of member filters, saved by an admin.
-- 4. member_audit: who changed a plan, an expiry, a designation or a card,
--    who decided a payment, and removals. Written by triggers, so a change
--    made in the dashboard is logged too. Rows can't be edited or removed.
-- 5. payment_days(): payments per Dhaka day for the collections page,
--    aggregated here so the API's 1000-row cap can't undercount.
-- 6. member_contact_summary(): each member's last contact, as one json value
--    for the same reason.
-- 7. staff_names(): names behind the ids above. profiles has no policy that
--    lets one admin read another's row.
--
-- Safe to re-run.
-- =============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Asked not to be contacted
-- ---------------------------------------------------------------------------

alter table public.members
  add column if not exists do_not_contact boolean not null default false;

grant update (do_not_contact) on table public.members to authenticated;

-- ---------------------------------------------------------------------------
-- 2. member_contacts
-- ---------------------------------------------------------------------------

create table if not exists public.member_contacts (
  id            bigint generated always as identity primary key,
  member_id     uuid not null references public.members (id) on delete cascade,
  channel       text not null check (channel in ('call', 'whatsapp', 'sms', 'email', 'in_person')),
  purpose       text not null check (purpose in ('renewal', 'upgrade', 'welcome', 'writing', 'event', 'other')),
  outcome       text not null check (outcome in ('messaged', 'reached', 'no_answer', 'call_back', 'will_pay', 'declined', 'wrong_number')),
  note          text check (note is null or char_length(note) <= 1000),
  -- Only the latest contact's date counts: logging another one settles it.
  follow_up_on  date,
  -- From the session, never from the form: not in the insert grant below.
  staff_id      uuid default auth.uid() references auth.users (id) on delete set null,
  created_at    timestamptz not null default now()
);

create index if not exists member_contacts_member_idx
  on public.member_contacts (member_id, created_at desc);

alter table public.member_contacts enable row level security;

revoke all on table public.member_contacts from public, anon, authenticated;
-- No update or delete: a log entry stands as written.
grant select on table public.member_contacts to authenticated;
grant insert (member_id, channel, purpose, outcome, note, follow_up_on)
  on table public.member_contacts to authenticated;

-- Admins only: a member must not read what was noted about them.
drop policy if exists member_contacts_admin_read on public.member_contacts;
create policy member_contacts_admin_read on public.member_contacts
  for select to authenticated using (public.is_admin());

drop policy if exists member_contacts_admin_insert on public.member_contacts;
create policy member_contacts_admin_insert on public.member_contacts
  for insert to authenticated with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. member_segments
-- ---------------------------------------------------------------------------

create table if not exists public.member_segments (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 1 and 60),
  -- The page's own filter query ("district=dhaka&role=donor"), read back
  -- through the same parser as the address bar.
  query       text not null check (char_length(query) between 1 and 500),
  created_by  uuid default auth.uid() references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);

create unique index if not exists member_segments_name_unique
  on public.member_segments (lower(btrim(name)));

alter table public.member_segments enable row level security;

revoke all on table public.member_segments from public, anon, authenticated;
grant select, delete on table public.member_segments to authenticated;
grant insert (name, query) on table public.member_segments to authenticated;

drop policy if exists member_segments_admin on public.member_segments;
create policy member_segments_admin on public.member_segments
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. member_audit
-- ---------------------------------------------------------------------------

-- No foreign keys: the log outlives the member and the admin it names.
create table if not exists public.member_audit (
  id           bigint generated always as identity primary key,
  member_id    uuid not null,
  member_code  text,
  -- Null when changed in the dashboard rather than by a signed-in admin.
  actor_id     uuid,
  action       text not null check (action in ('changed', 'payment_approved', 'payment_rejected', 'removed')),
  -- {"plan": ["free", "general"], …}: before and after.
  changes      jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);

create index if not exists member_audit_member_idx
  on public.member_audit (member_id, created_at desc);

alter table public.member_audit enable row level security;

revoke all on table public.member_audit from public, anon, authenticated;
grant select on table public.member_audit to authenticated;

drop policy if exists member_audit_admin_read on public.member_audit;
create policy member_audit_admin_read on public.member_audit
  for select to authenticated using (public.is_admin());

create or replace function public.refuse_audit_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'The member change log cannot be edited.' using errcode = '42501';
end;
$$;

revoke all on function public.refuse_audit_change() from public, anon, authenticated;

drop trigger if exists member_audit_is_final on public.member_audit;
create trigger member_audit_is_final
  before update or delete or truncate on public.member_audit
  for each statement execute function public.refuse_audit_change();

create or replace function public.log_member_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_changes jsonb := '{}'::jsonb;
begin
  if tg_op = 'DELETE' then
    insert into public.member_audit (member_id, member_code, actor_id, action)
    values (old.id, old.member_code, auth.uid(), 'removed');
    return null;
  end if;

  if new.plan is distinct from old.plan then
    v_changes := v_changes || jsonb_build_object('plan', jsonb_build_array(old.plan, new.plan));
  end if;
  if new.expires_at is distinct from old.expires_at then
    v_changes := v_changes || jsonb_build_object('expires_at', jsonb_build_array(old.expires_at, new.expires_at));
  end if;
  if new.designation is distinct from old.designation then
    v_changes := v_changes || jsonb_build_object('designation', jsonb_build_array(old.designation, new.designation));
  end if;
  if new.do_not_contact is distinct from old.do_not_contact then
    v_changes := v_changes || jsonb_build_object('do_not_contact', jsonb_build_array(old.do_not_contact, new.do_not_contact));
  end if;
  -- That it changed, never the token itself: it is what makes a card verify.
  if new.verify_token is distinct from old.verify_token then
    v_changes := v_changes || jsonb_build_object('card_reissued', true);
  end if;

  insert into public.member_audit (member_id, member_code, actor_id, action, changes)
  values (new.id, new.member_code, auth.uid(), 'changed', v_changes);
  return null;
end;
$$;

revoke all on function public.log_member_change() from public, anon, authenticated;

drop trigger if exists members_log_change on public.members;
create trigger members_log_change
  after update on public.members
  for each row
  -- A member editing their own phone or photo is not logged.
  when ((old.plan, old.expires_at, old.designation, old.do_not_contact, old.verify_token)
        is distinct from
        (new.plan, new.expires_at, new.designation, new.do_not_contact, new.verify_token))
  execute function public.log_member_change();

drop trigger if exists members_log_removal on public.members;
create trigger members_log_removal
  after delete on public.members
  for each row execute function public.log_member_change();

create or replace function public.log_payment_decision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.member_audit (member_id, member_code, actor_id, action, changes)
  select new.member_id, m.member_code, auth.uid(), 'payment_' || new.status,
         jsonb_build_object('payment_id', new.id, 'amount', new.amount, 'plan', new.plan)
    from public.members m
   where m.id = new.member_id;
  return null;
end;
$$;

revoke all on function public.log_payment_decision() from public, anon, authenticated;

drop trigger if exists member_payments_log_decision on public.member_payments;
create trigger member_payments_log_decision
  after update on public.member_payments
  for each row
  when (old.status is distinct from new.status and new.status in ('approved', 'rejected'))
  execute function public.log_payment_decision();

-- ---------------------------------------------------------------------------
-- 5. Collections
-- ---------------------------------------------------------------------------

create index if not exists member_payments_created_idx
  on public.member_payments (created_at desc);

-- By the day a payment was sent in, whatever happened to it later, so a day's
-- accepted and waiting amounts always add up to what came in that day.
create or replace function public.payment_days(p_from date, p_to date)
returns table (day date, method text, status text, payments integer, amount bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrators only.' using errcode = '42501';
  end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 366 then
    raise exception 'Choose a period of up to a year.' using errcode = '22023';
  end if;

  return query
  select (p.created_at at time zone 'Asia/Dhaka')::date, p.method, p.status,
         count(*)::integer, sum(p.amount)::bigint
    from public.member_payments p
   where p.created_at >= (p_from::timestamp at time zone 'Asia/Dhaka')
     and p.created_at < ((p_to + 1)::timestamp at time zone 'Asia/Dhaka')
   group by 1, 2, 3
   order by 1;
end;
$$;

revoke all on function public.payment_days(date, date) from public, anon;
grant execute on function public.payment_days(date, date) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Last contact per member
-- ---------------------------------------------------------------------------

create or replace function public.member_contact_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrators only.' using errcode = '42501';
  end if;

  return (
    select coalesce(jsonb_agg(to_jsonb(s)), '[]'::jsonb)
      from (
        select distinct on (c.member_id)
               c.member_id, c.created_at as last_at, c.channel, c.outcome, c.follow_up_on,
               count(*) filter (where c.created_at > now() - interval '7 days')
                 over (partition by c.member_id) as week
          from public.member_contacts c
         order by c.member_id, c.created_at desc, c.id desc
      ) s
  );
end;
$$;

revoke all on function public.member_contact_summary() from public, anon;
grant execute on function public.member_contact_summary() to authenticated;

-- ---------------------------------------------------------------------------
-- 7. Staff names
-- ---------------------------------------------------------------------------

create or replace function public.staff_names(p_ids uuid[])
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrators only.' using errcode = '42501';
  end if;

  -- Whoever decided a payment or logged a call, still on the staff or not.
  -- Anyone else's id resolves to nothing, so this can't look up members.
  return (
    select coalesce(jsonb_object_agg(u.id, coalesce(nullif(btrim(p.full_name), ''), u.email)), '{}'::jsonb)
      from auth.users u
      left join public.profiles p on p.id = u.id
     where u.id = any (p_ids)
       and (
         p.role in ('admin', 'editor')
         or exists (select 1 from public.member_payments x where x.reviewed_by = u.id)
         or exists (select 1 from public.member_contacts x where x.staff_id = u.id)
         or exists (select 1 from public.member_audit x where x.actor_id = u.id)
       )
  );
end;
$$;

revoke all on function public.staff_names(uuid[]) from public, anon;
grant execute on function public.staff_names(uuid[]) to authenticated;

commit;

notify pgrst, 'reload schema';
