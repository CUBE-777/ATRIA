-- ATRIA Phase 2 / 03 — projects, project_images
-- These tables are ADMIN-ONLY at the table level. Public visitors read via the views in migration 05.

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 100),
  category_id uuid references public.categories (id) on delete restrict,
  title jsonb not null check (public.is_valid_i18n(title)),
  client_name text check (client_name is null or length(btrim(client_name)) between 1 and 200),
  client_publishable boolean not null default false, -- client names are PRIVATE by default
  description jsonb not null default '{}'::jsonb check (public.is_valid_i18n(description)),
  challenge jsonb not null default '{}'::jsonb check (public.is_valid_i18n(challenge)),
  solution jsonb not null default '{}'::jsonb check (public.is_valid_i18n(solution)),
  deliverables jsonb not null default '{}'::jsonb check (public.is_valid_i18n_list(deliverables)),
  technologies text[] not null default '{}' check (cardinality(technologies) <= 30),
  project_url text check (project_url is null or (project_url ~* '^https?://[^[:space:]]+$' and length(project_url) <= 500)),
  cover_image_id uuid,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_publishable_needs_client check (not client_publishable or client_name is not null),
  constraint projects_published_requirements check (
    status <> 'published'
    or (category_id is not null and published_at is not null
        and public.i18n_complete(title) and public.i18n_complete(description))
  )
);

create index projects_published_idx on public.projects (sort_order, published_at desc) where status = 'published';
create index projects_category_idx on public.projects (category_id);

create or replace function public.projects_set_published_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' then
    new.published_at := coalesce(new.published_at, now());
  else
    new.published_at := null;
  end if;
  return new;
end;
$$;
revoke all on function public.projects_set_published_at() from public, anon, authenticated;

create trigger projects_set_published_at before insert or update on public.projects
  for each row execute function public.projects_set_published_at();
create trigger projects_set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();

-- ---------- project_images ----------
-- storage_path: object in the PRIVATE bucket (source of truth, admin only).
-- public_path : copy in the PUBLIC bucket; NULL until the project is published and the copy is made.
create table public.project_images (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  storage_path text not null unique
    check (storage_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[A-Za-z0-9._-]{1,150}$'),
  public_path text unique
    check (public_path is null or public_path ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[A-Za-z0-9._-]{1,150}$'),
  alt jsonb not null default '{}'::jsonb check (public.is_valid_i18n(alt)),
  sort_order integer not null default 0,
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  created_at timestamptz not null default now(),
  constraint project_images_paths_in_project_folder check (
    starts_with(storage_path, project_id::text || '/')
    and (public_path is null or starts_with(public_path, project_id::text || '/'))
  ),
  constraint project_images_project_id_id_key unique (project_id, id)
);
create index project_images_project_idx on public.project_images (project_id, sort_order);

-- Cover image must belong to the same project; deleting the image only clears cover_image_id.
alter table public.projects
  add constraint projects_cover_image_fk
  foreign key (id, cover_image_id) references public.project_images (project_id, id)
  on delete set null (cover_image_id);

-- ---------- RLS: admin only ----------
alter table public.projects enable row level security;
create policy projects_admin_all on public.projects
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

alter table public.project_images enable row level security;
create policy project_images_admin_all on public.project_images
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- anon has NO privileges on these tables (private columns such as client_name stay unreachable).
revoke all on public.projects, public.project_images from public, anon, authenticated;
grant select, insert, update, delete on public.projects, public.project_images to authenticated;
