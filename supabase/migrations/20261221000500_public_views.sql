-- ATRIA Phase 2 / 05 — safe public views
-- These views intentionally run with the OWNER's rights (security_invoker = false) so anonymous
-- visitors can read published rows WITHOUT any privilege on the base tables. Only safe columns are
-- exposed; client_name appears only when client_publishable = true. (Supabase's linter flags
-- "security definer view" — this is intentional here; see project-docs/SUPABASE_SETUP.md.)

create view public.public_projects with (security_invoker = false) as
select
  p.id,
  p.slug,
  p.category_id,
  p.title,
  case when p.client_publishable then p.client_name end as client_name,
  p.description,
  p.challenge,
  p.solution,
  p.deliverables,
  p.technologies,
  p.project_url,
  p.cover_image_id,
  p.published_at,
  p.sort_order
from public.projects p
where p.status = 'published';

-- Never exposes storage_path (private bucket) — only the public copy's path.
create view public.public_project_images with (security_invoker = false) as
select
  i.id,
  i.project_id,
  i.public_path,
  i.alt,
  i.sort_order,
  i.width,
  i.height
from public.project_images i
join public.projects p on p.id = i.project_id
where p.status = 'published'
  and i.public_path is not null;

revoke all on public.public_projects, public.public_project_images from public, anon, authenticated;
grant select on public.public_projects, public.public_project_images to anon, authenticated;
