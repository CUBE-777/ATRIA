-- ATRIA Phase 2 / 06 — Storage buckets and policies
-- project-media-private : drafts / unpublished / source files. NO public access. Admin only.
-- project-media-public  : ONLY copies of assets of PUBLISHED projects. Public URL read; admin write.
-- Object names must be "<project_id>/<file>" in both buckets.
-- NOTE: do not ALTER storage.objects here (owned by Supabase); RLS is already enabled on it.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('project-media-public',  'project-media-public',  true,  5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('project-media-private', 'project-media-private', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ----- private bucket: admin only, every operation -----
create policy project_media_private_admin_all on storage.objects
  for all to authenticated
  using (bucket_id = 'project-media-private' and (select public.is_admin()))
  with check (bucket_id = 'project-media-private' and (select public.is_admin()));

-- ----- public bucket -----
-- Reads happen through the bucket's public URL. There is deliberately NO anon SELECT policy,
-- so visitors cannot list or enumerate objects through the API.
create policy project_media_public_admin_select on storage.objects
  for select to authenticated
  using (bucket_id = 'project-media-public' and (select public.is_admin()));

-- An object may be written to the public bucket only if its first folder is a PUBLISHED project id.
create policy project_media_public_admin_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'project-media-public'
    and (select public.is_admin())
    and exists (
      select 1 from public.projects p
      where p.id::text = (storage.foldername(name))[1] and p.status = 'published'
    )
  );

create policy project_media_public_admin_update on storage.objects
  for update to authenticated
  using (bucket_id = 'project-media-public' and (select public.is_admin()))
  with check (
    bucket_id = 'project-media-public'
    and (select public.is_admin())
    and exists (
      select 1 from public.projects p
      where p.id::text = (storage.foldername(name))[1] and p.status = 'published'
    )
  );

create policy project_media_public_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'project-media-public' and (select public.is_admin()));
