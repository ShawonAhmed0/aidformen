-- =============================================================================
-- Aid For Men Foundation — staff roles: superadmin, admin, editor
-- =============================================================================
-- 1. profiles.role gains 'editor': writes and publishes Media Center and
--    Research posts, uploads their files, nothing else. is_admin() still means
--    role = 'admin', so every existing admin-only policy keeps editors out.
--    The superadmin stays role = 'admin' + can_manage_admins.
-- 2. can_post(): admin or editor. Opens posts (archive_entries / _media /
--    _attachments) and the post folders of the media bucket to editors.
-- 3. admin_set_staff_role(): the superadmin's one way to make someone an
--    admin or editor, change it, or take it away. The app's service key only
--    creates the sign-in (auth.admin.createUser); the role is set here, with
--    the superadmin's own session, so the database still does the check.
-- 4. list_staff_accounts() / lookup_staff_candidate(): admins and editors for
--    the access page. Left joins: members who joined after the membership
--    rework have no profiles row.
--
-- The 0011 functions (list_admin_accounts, lookup_admin_candidate,
-- promote_admin_by_email) stay: the deployed site calls them until the next
-- deploy. Our own error code here is P0013 (P0010-P0012 are membership).
--
-- Safe to re-run.
-- =============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Who may post
-- ---------------------------------------------------------------------------

create or replace function public.can_post()
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'editor')
  );
$$;

-- anon too: the public read policies below call it for every visitor (it is
-- simply false for them). Without the grant, reading posts signed out fails.
revoke all on function public.can_post() from public;
grant execute on function public.can_post() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Posts: editors read drafts and write, like admins
-- ---------------------------------------------------------------------------

drop policy if exists archive_entries_public_read on public.archive_entries;
create policy archive_entries_public_read on public.archive_entries
  for select using (is_published or public.can_post());

drop policy if exists archive_entries_admin_write on public.archive_entries;
create policy archive_entries_admin_write on public.archive_entries
  for all using (public.can_post()) with check (public.can_post());

drop policy if exists archive_media_public_read on public.archive_media;
create policy archive_media_public_read on public.archive_media
  for select using (
    exists (
      select 1 from public.archive_entries e
      where e.id = archive_media.entry_id
        and (e.is_published or public.can_post())
    )
  );

drop policy if exists archive_media_admin_write on public.archive_media;
create policy archive_media_admin_write on public.archive_media
  for all using (public.can_post()) with check (public.can_post());

drop policy if exists archive_attachments_public_read on public.archive_attachments;
create policy archive_attachments_public_read on public.archive_attachments
  for select using (
    exists (
      select 1 from public.archive_entries entry
      where entry.id = archive_attachments.entry_id
        and (entry.is_published or public.can_post())
    )
  );

drop policy if exists archive_attachments_admin_write on public.archive_attachments;
create policy archive_attachments_admin_write on public.archive_attachments
  for all using (public.can_post()) with check (public.can_post());

-- ---------------------------------------------------------------------------
-- 3. Storage: editors upload into the post folders of the media bucket
-- ---------------------------------------------------------------------------
-- Posts upload to archive/, documents/ and audio/. documents/ also holds the
-- team page's files and the membership QR image, so there an editor may only
-- replace or delete what they uploaded. The admin policies from 0001 still
-- give admins the whole bucket (policies are OR-ed); carousel stays admin-only.

drop policy if exists media_editor_insert on storage.objects;
create policy media_editor_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'media'
    and (storage.foldername(name))[1] in ('archive', 'documents', 'audio')
    and public.can_post()
  );

drop policy if exists media_editor_update on storage.objects;
create policy media_editor_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'media'
    and public.can_post()
    and (
      (storage.foldername(name))[1] in ('archive', 'audio')
      or ((storage.foldername(name))[1] = 'documents' and owner_id = auth.uid()::text)
    )
  )
  with check (
    bucket_id = 'media'
    and public.can_post()
    and (storage.foldername(name))[1] in ('archive', 'documents', 'audio')
  );

drop policy if exists media_editor_delete on storage.objects;
create policy media_editor_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'media'
    and public.can_post()
    and (
      (storage.foldername(name))[1] in ('archive', 'audio')
      or ((storage.foldername(name))[1] = 'documents' and owner_id = auth.uid()::text)
    )
  );

-- ---------------------------------------------------------------------------
-- 4. Audit: record role changes and removals, and which role
-- ---------------------------------------------------------------------------

alter table public.admin_access_audit add column if not exists role text;

do $$
declare
  v_name text;
begin
  for v_name in
    select conname from pg_constraint
    where conrelid = 'public.admin_access_audit'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%action%'
  loop
    execute format('alter table public.admin_access_audit drop constraint %I', v_name);
  end loop;
end $$;

alter table public.admin_access_audit
  add constraint admin_access_audit_action_check
  check (action in ('granted', 'role_changed', 'revoked'));

-- ---------------------------------------------------------------------------
-- 5. Superadmin: set a staff role
-- ---------------------------------------------------------------------------

create or replace function public.admin_set_staff_role(p_user uuid, p_role text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old text;
  v_manager boolean;
  v_name text;
begin
  if auth.uid() is null or not public.can_manage_admins() then
    raise exception 'Only a superadmin can change staff access.' using errcode = '42501';
  end if;

  if p_role is null or p_role not in ('admin', 'editor', 'member') then
    raise exception 'Unknown role.' using errcode = '22023';
  end if;

  if p_user = auth.uid() then
    raise exception 'You cannot change your own access.' using errcode = 'P0013';
  end if;

  if not exists (
    select 1 from auth.users u where u.id = p_user and u.deleted_at is null
  ) then
    return 'not_found';
  end if;

  -- A member who joined after the membership rework has no profiles row yet.
  -- The insert trigger files it as a plain member; the update below, under
  -- the audited-grant marker, is what changes the role.
  if not exists (select 1 from public.profiles where id = p_user) then
    select coalesce(
             nullif(btrim(m.full_name), ''),
             nullif(btrim(u.raw_user_meta_data ->> 'full_name'), '')
           )
      into v_name
      from auth.users u
      left join public.members m on m.id = u.id
     where u.id = p_user;

    insert into public.profiles (id, full_name, status, approved_at, approved_by)
    values (p_user, v_name, 'approved', now(), auth.uid())
    on conflict (id) do nothing;
  end if;

  select role, can_manage_admins into v_old, v_manager
    from public.profiles where id = p_user
    for update;

  -- Superadmins are added and removed only by a database operator.
  if v_manager then
    raise exception 'A superadmin''s access cannot be changed here.' using errcode = '42501';
  end if;

  if coalesce(v_old, 'member') = p_role then
    return 'unchanged';
  end if;

  perform pg_catalog.set_config('app.admin_access_grant', 'true', true);

  update public.profiles
     set role = p_role,
         status = 'approved',
         approved_at = coalesce(approved_at, now()),
         approved_by = coalesce(approved_by, auth.uid())
   where id = p_user;

  perform pg_catalog.set_config('app.admin_access_grant', 'false', true);

  insert into public.admin_access_audit (actor_id, target_user_id, action, role)
  values (
    auth.uid(),
    p_user,
    case
      when p_role = 'member' then 'revoked'
      when coalesce(v_old, 'member') in ('admin', 'editor') then 'role_changed'
      else 'granted'
    end,
    p_role
  );

  return 'updated';
end;
$$;

revoke all on function public.admin_set_staff_role(uuid, text) from public, anon;
grant execute on function public.admin_set_staff_role(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Superadmin: list staff, look up an existing account
-- ---------------------------------------------------------------------------

create or replace function public.list_staff_accounts()
returns table (
  id uuid,
  email text,
  full_name text,
  avatar_url text,
  role text,
  is_superadmin boolean,
  created_at timestamptz
)
language plpgsql
security definer
stable
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.can_manage_admins() then
    raise exception 'Only a superadmin can list staff.' using errcode = '42501';
  end if;

  return query
  select p.id, u.email::text, p.full_name, p.avatar_url, p.role,
         p.can_manage_admins, p.created_at
    from public.profiles p
    join auth.users u on u.id = p.id
   where p.role in ('admin', 'editor')
     and u.deleted_at is null
   order by p.can_manage_admins desc,
            case p.role when 'admin' then 0 else 1 end,
            p.created_at;
end;
$$;

revoke all on function public.list_staff_accounts() from public, anon;
grant execute on function public.list_staff_accounts() to authenticated;

create or replace function public.lookup_staff_candidate(target_email text)
returns table (
  outcome text,
  user_id uuid,
  full_name text,
  avatar_url text,
  role text,
  is_superadmin boolean
)
language plpgsql
security definer
stable
set search_path = ''
as $$
declare
  v_email text := lower(btrim(coalesce(target_email, '')));
begin
  if auth.uid() is null or not public.can_manage_admins() then
    raise exception 'Only a superadmin can look up accounts.' using errcode = '42501';
  end if;

  if char_length(v_email) = 0
     or char_length(v_email) > 254
     or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    return query select 'invalid'::text, null::uuid, null::text, null::text, null::text, false;
    return;
  end if;

  return query
  select 'found'::text,
         u.id,
         coalesce(p.full_name, m.full_name, u.raw_user_meta_data ->> 'full_name'),
         coalesce(p.avatar_url, m.photo_url),
         coalesce(p.role, 'member'),
         coalesce(p.can_manage_admins, false)
    from auth.users u
    left join public.profiles p on p.id = u.id
    left join public.members m on m.id = u.id
   where lower(u.email) = v_email
     and u.deleted_at is null
   limit 1;

  if not found then
    return query select 'not_found'::text, null::uuid, null::text, null::text, null::text, false;
  end if;
end;
$$;

revoke all on function public.lookup_staff_candidate(text) from public, anon;
grant execute on function public.lookup_staff_candidate(text) to authenticated;

commit;
