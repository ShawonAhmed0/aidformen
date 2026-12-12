-- Member identity documents: a photo of the member's NID, passport or birth
-- certificate, required when joining alongside the card photo.
--
-- 1. members.id_document_type / id_document_path. A storage path, not a URL:
--    the file lives in a private bucket and is opened through short signed
--    links. The check keeps the path inside the member's own folder, so a
--    member can't point their row at someone else's document.
-- 2. The private `member-documents` bucket. Members write and read only their
--    own folder (`<uid>/…`); admins read and delete any.
--
-- Required-ness is enforced by saveMemberProfile, not here: a NOT NULL would
-- also bind admin repairs and any row written before this migration.
--
-- Safe to re-run.

alter table public.members
  add column if not exists id_document_type text
    check (id_document_type is null or id_document_type in ('nid', 'passport', 'birth_certificate'));

alter table public.members
  add column if not exists id_document_path text;

alter table public.members drop constraint if exists members_id_document_path_own;
alter table public.members
  add constraint members_id_document_path_own
    check (
      id_document_path is null
      or (char_length(id_document_path) <= 300 and split_part(id_document_path, '/', 1) = id::text)
    );

grant insert (id_document_type, id_document_path) on table public.members to authenticated;
grant update (id_document_type, id_document_path) on table public.members to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('member-documents', 'member-documents', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists member_documents_owner_insert on storage.objects;
create policy member_documents_owner_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'member-documents' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists member_documents_owner_read on storage.objects;
create policy member_documents_owner_read on storage.objects
  for select to authenticated
  using (bucket_id = 'member-documents'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

drop policy if exists member_documents_owner_delete on storage.objects;
create policy member_documents_owner_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'member-documents'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
