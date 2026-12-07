-- =============================================================================
-- Aid For Men Foundation — membership (Tier 1)
-- =============================================================================
-- 1. members: one row per member, keyed by their login. Holds the public card
--    fields (name, photo, designation, district, blood group, member ID) and
--    the private ones (phone, email, NID, address) in one row that nobody but
--    the member and admins can read. The public card (Tier 2) will come from a
--    SECURITY DEFINER function that returns only the card fields.
-- 2. member_payments: Bangla QR payments submitted with a transaction ID and a
--    screenshot, verified by an admin.
-- 3. membership_settings: fees, the QR image and the payment instructions.
-- 4. Storage: `member-photos` (public: the photo is on the card) and
--    `member-payments` (private screenshots), each written only under the
--    member's own folder.
-- 5. Drops profiles_member_read, the forum-era policy that let any approved
--    account read every profile, phone numbers included.
--
-- Privilege model: a member may insert and edit only their own profile
-- columns (column grants + RLS). Plan, expiry, member ID and designation
-- change only through the admin functions below, and payments only through
-- submit_member_payment, which prices them itself.
--
-- Safe to re-run.
-- =============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. members
-- ---------------------------------------------------------------------------

create sequence if not exists public.member_no_seq;
revoke all on sequence public.member_no_seq from public, anon, authenticated;

create table if not exists public.members (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text not null check (char_length(btrim(full_name)) between 1 and 120),
  full_name_en  text check (full_name_en is null or char_length(full_name_en) <= 120),
  -- Normalised by the app to 01XXXXXXXXX.
  phone         text not null check (phone ~ '^01[3-9][0-9]{8}$'),
  -- From the session, never from the form: not in the insert grant below.
  email         text default (auth.jwt() ->> 'email'),
  district      text check (district is null or district ~ '^[a-z]+$'),
  blood_group   text check (blood_group is null or blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  interests     text[] not null default '{}' check (cardinality(interests) <= 20),
  -- Bangladeshi NID: 10 (smart card), 13 or 17 digits (older cards).
  nid           text check (nid is null or nid ~ '^([0-9]{10}|[0-9]{13}|[0-9]{17})$'),
  address       text check (address is null or char_length(address) <= 500),
  photo_url     text check (photo_url is null or char_length(photo_url) <= 1000),

  -- Admin-controlled from here down.
  plan          text not null default 'free' check (plan in ('free', 'general', 'lifetime')),
  -- General members only; active while in the future. Status is derived
  -- from this, never stored, so nothing has to run when a month ends.
  expires_at    timestamptz,
  member_no     integer unique,
  member_code   text unique,
  designation   text check (designation is null or char_length(designation) <= 80),
  designation_en text check (designation_en is null or char_length(designation_en) <= 80),
  joined_at     timestamptz,

  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists members_plan_idx on public.members (plan);
create index if not exists members_district_idx on public.members (district);
create index if not exists members_created_idx on public.members (created_at desc);

alter table public.members enable row level security;

revoke all on table public.members from public, anon, authenticated;
grant select on table public.members to authenticated;
grant insert (id, full_name, full_name_en, phone, district, blood_group, interests, nid, address, photo_url)
  on table public.members to authenticated;
grant update (full_name, full_name_en, phone, district, blood_group, interests, nid, address, photo_url)
  on table public.members to authenticated;
grant delete on table public.members to authenticated;

drop policy if exists members_self_read on public.members;
create policy members_self_read on public.members
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

drop policy if exists members_self_insert on public.members;
create policy members_self_insert on public.members
  for insert to authenticated
  with check (id = auth.uid());

drop policy if exists members_self_update on public.members;
create policy members_self_update on public.members
  for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

drop policy if exists members_admin_delete on public.members;
create policy members_admin_delete on public.members
  for delete to authenticated
  using (public.is_admin());

create or replace function public.touch_member_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.touch_member_updated_at() from public, anon, authenticated;

drop trigger if exists members_touch_updated_at on public.members;
create trigger members_touch_updated_at
  before update on public.members
  for each row execute function public.touch_member_updated_at();

-- ---------------------------------------------------------------------------
-- 2. membership_settings
-- ---------------------------------------------------------------------------

create table if not exists public.membership_settings (
  id               boolean primary key default true check (id),
  admission_fee    integer not null default 100 check (admission_fee between 0 and 100000),
  monthly_fee      integer not null default 50 check (monthly_fee between 1 and 100000),
  yearly_fee       integer not null default 500 check (yearly_fee between 1 and 1000000),
  qr_image_url     text check (qr_image_url is null or char_length(qr_image_url) <= 1000),
  pay_to_name      text check (pay_to_name is null or char_length(pay_to_name) <= 120),
  pay_to_number    text check (pay_to_number is null or char_length(pay_to_number) <= 60),
  instructions     text check (instructions is null or char_length(instructions) <= 2000),
  instructions_en  text check (instructions_en is null or char_length(instructions_en) <= 2000),
  updated_at       timestamptz not null default now()
);

insert into public.membership_settings (id) values (true) on conflict (id) do nothing;

alter table public.membership_settings enable row level security;

revoke all on table public.membership_settings from public, anon, authenticated;
-- The fees and the QR are shown on the public membership page.
grant select on table public.membership_settings to anon, authenticated;
grant update (admission_fee, monthly_fee, yearly_fee, qr_image_url, pay_to_name, pay_to_number,
              instructions, instructions_en, updated_at)
  on table public.membership_settings to authenticated;

drop policy if exists membership_settings_read on public.membership_settings;
create policy membership_settings_read on public.membership_settings
  for select to anon, authenticated
  using (true);

drop policy if exists membership_settings_admin_update on public.membership_settings;
create policy membership_settings_admin_update on public.membership_settings
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. member_payments
-- ---------------------------------------------------------------------------

create table if not exists public.member_payments (
  id               uuid primary key default gen_random_uuid(),
  member_id        uuid not null references public.members (id) on delete cascade,
  plan             text not null check (plan in ('general', 'lifetime')),
  -- General: months bought (12 = the yearly fee). Lifetime: null.
  months           integer check (months is null or months between 1 and 24),
  admission        boolean not null default false,
  -- Priced by submit_member_payment, not typed by the member — except a
  -- lifetime donation, whose amount the member states and an admin judges.
  amount           integer not null check (amount between 1 and 100000000),
  method           text not null check (method in ('bkash', 'nagad', 'rocket', 'upay', 'bank', 'other')),
  paid_from        text check (paid_from is null or char_length(paid_from) <= 40),
  trx_id           text not null check (char_length(trx_id) between 4 and 40),
  screenshot_path  text check (screenshot_path is null or char_length(screenshot_path) <= 300),
  status           text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reject_reason    text check (reject_reason is null or char_length(reject_reason) <= 500),
  reviewed_by      uuid references auth.users (id) on delete set null,
  reviewed_at      timestamptz,
  created_at       timestamptz not null default now(),
  constraint member_payments_months_match check ((plan = 'general') = (months is not null))
);

-- A transaction ID pays for one thing. A rejected one may be submitted again
-- (say the screenshot was unreadable).
create unique index if not exists member_payments_trx_unique
  on public.member_payments (upper(trx_id))
  where status <> 'rejected';
create index if not exists member_payments_member_idx on public.member_payments (member_id, created_at desc);
create index if not exists member_payments_status_idx on public.member_payments (status, created_at);

alter table public.member_payments enable row level security;

revoke all on table public.member_payments from public, anon, authenticated;
grant select on table public.member_payments to authenticated;

drop policy if exists member_payments_read on public.member_payments;
create policy member_payments_read on public.member_payments
  for select to authenticated
  using (member_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- 4. Functions
-- ---------------------------------------------------------------------------

-- Submit a payment for verification. Prices it from membership_settings, adds
-- the admission fee to a member's first paid plan, and allows one pending
-- payment at a time so the admission fee can't be charged twice.
create or replace function public.submit_member_payment(
  p_plan text,
  p_months integer,
  p_amount integer,
  p_method text,
  p_paid_from text,
  p_trx_id text,
  p_screenshot_path text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_settings public.membership_settings;
  v_member public.members;
  v_admission boolean := false;
  v_amount integer;
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Not signed in.' using errcode = '42501';
  end if;

  select * into v_member from public.members where id = v_uid;
  if not found then
    raise exception 'Complete your member profile first.' using errcode = 'P0001';
  end if;

  if exists (select 1 from public.member_payments where member_id = v_uid and status = 'pending') then
    raise exception 'A payment is already waiting for verification.' using errcode = 'P0002';
  end if;

  if p_screenshot_path is not null
     and split_part(p_screenshot_path, '/', 1) <> v_uid::text then
    raise exception 'Screenshot path does not belong to this member.' using errcode = '42501';
  end if;

  select * into v_settings from public.membership_settings where id;

  if p_plan = 'general' then
    if p_months is null or p_months not in (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12) then
      raise exception 'Choose between 1 and 12 months.' using errcode = '22023';
    end if;
    if v_member.plan = 'lifetime' then
      raise exception 'Lifetime members have nothing to renew.' using errcode = 'P0003';
    end if;
    v_admission := not exists (
      select 1 from public.member_payments
      where member_id = v_uid and status = 'approved'
    ) and v_member.member_code is null;
    v_amount := case when p_months = 12 then v_settings.yearly_fee else v_settings.monthly_fee * p_months end
                + case when v_admission then v_settings.admission_fee else 0 end;
  elsif p_plan = 'lifetime' then
    if p_amount is null or p_amount < 1 then
      raise exception 'Enter the amount donated.' using errcode = '22023';
    end if;
    p_months := null;
    v_amount := p_amount;
  else
    raise exception 'Unknown plan.' using errcode = '22023';
  end if;

  insert into public.member_payments (
    member_id, plan, months, admission, amount, method, paid_from, trx_id, screenshot_path
  ) values (
    v_uid, p_plan, p_months, v_admission, v_amount, p_method,
    nullif(btrim(p_paid_from), ''), upper(btrim(p_trx_id)), p_screenshot_path
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.submit_member_payment(text, integer, integer, text, text, text, text) from public, anon;
grant execute on function public.submit_member_payment(text, integer, integer, text, text, text, text) to authenticated;

-- Gives a member their ID on first activation: AFM-<year joined>-<running no.>.
create or replace function public.assign_member_code(p_member uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_no integer;
begin
  if exists (select 1 from public.members where id = p_member and member_no is null) then
    v_no := nextval('public.member_no_seq');
    update public.members
    set member_no = v_no,
        member_code = 'AFM-' || to_char(now() at time zone 'Asia/Dhaka', 'YYYY') || '-' || lpad(v_no::text, 5, '0'),
        joined_at = coalesce(joined_at, now())
    where id = p_member;
  end if;
end;
$$;

revoke all on function public.assign_member_code(uuid) from public, anon, authenticated;

create or replace function public.approve_member_payment(p_payment uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pay public.member_payments;
  v_member public.members;
begin
  if not public.is_admin() then
    raise exception 'Administrator permission required.' using errcode = '42501';
  end if;

  select * into v_pay from public.member_payments where id = p_payment for update;
  if not found then
    raise exception 'Payment not found.' using errcode = 'P0001';
  end if;
  if v_pay.status <> 'pending' then
    raise exception 'This payment has already been reviewed.' using errcode = 'P0002';
  end if;

  select * into v_member from public.members where id = v_pay.member_id for update;

  if v_pay.plan = 'lifetime' then
    update public.members set plan = 'lifetime', expires_at = null where id = v_member.id;
  elsif v_member.plan <> 'lifetime' then
    -- Renewing early adds to the time left; renewing late starts from today.
    update public.members
    set plan = 'general',
        expires_at = greatest(coalesce(v_member.expires_at, now()), now())
                     + make_interval(months => v_pay.months)
    where id = v_member.id;
  end if;

  perform public.assign_member_code(v_member.id);

  update public.member_payments
  set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now(), reject_reason = null
  where id = p_payment;
end;
$$;

revoke all on function public.approve_member_payment(uuid) from public, anon;
grant execute on function public.approve_member_payment(uuid) to authenticated;

create or replace function public.reject_member_payment(p_payment uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator permission required.' using errcode = '42501';
  end if;

  update public.member_payments
  set status = 'rejected',
      reject_reason = nullif(left(btrim(coalesce(p_reason, '')), 500), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = p_payment and status = 'pending';

  if not found then
    raise exception 'This payment has already been reviewed.' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.reject_member_payment(uuid, text) from public, anon;
grant execute on function public.reject_member_payment(uuid, text) to authenticated;

-- An admin's direct edit: designation, and plan/expiry for a payment made in
-- cash or recorded outside the site. Giving a paid plan also gives a member ID.
create or replace function public.admin_update_member(
  p_member uuid,
  p_plan text,
  p_expires_at timestamptz,
  p_designation text,
  p_designation_en text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator permission required.' using errcode = '42501';
  end if;
  if p_plan not in ('free', 'general', 'lifetime') then
    raise exception 'Unknown plan.' using errcode = '22023';
  end if;

  update public.members
  set plan = p_plan,
      expires_at = case when p_plan = 'general' then p_expires_at else null end,
      designation = nullif(left(btrim(coalesce(p_designation, '')), 80), ''),
      designation_en = nullif(left(btrim(coalesce(p_designation_en, '')), 80), '')
  where id = p_member;

  if not found then
    raise exception 'Member not found.' using errcode = 'P0001';
  end if;

  if p_plan <> 'free' then
    perform public.assign_member_code(p_member);
  end if;
end;
$$;

revoke all on function public.admin_update_member(uuid, text, timestamptz, text, text) from public, anon;
grant execute on function public.admin_update_member(uuid, text, timestamptz, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('member-photos', 'member-photos', true, 3145728,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('member-payments', 'member-payments', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists member_photos_owner_insert on storage.objects;
create policy member_photos_owner_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'member-photos' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists member_photos_owner_delete on storage.objects;
create policy member_photos_owner_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'member-photos'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

drop policy if exists member_payments_owner_insert on storage.objects;
create policy member_payments_owner_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'member-payments' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists member_payments_owner_read on storage.objects;
create policy member_payments_owner_read on storage.objects
  for select to authenticated
  using (bucket_id = 'member-payments'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

drop policy if exists member_payments_owner_delete on storage.objects;
create policy member_payments_owner_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'member-payments'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- ---------------------------------------------------------------------------
-- 6. Close the forum-era profile read
-- ---------------------------------------------------------------------------

drop policy if exists profiles_member_read on public.profiles;

commit;

notify pgrst, 'reload schema';
