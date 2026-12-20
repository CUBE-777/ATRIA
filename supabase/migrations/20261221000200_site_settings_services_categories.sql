-- ATRIA Phase 2 / 02 — site_settings, services, categories

-- ---------- site_settings ----------
create table public.site_settings (
  key text primary key check (key ~ '^[a-z0-9_.-]{1,100}$'),
  value jsonb not null check (pg_column_size(value) <= 20000),
  is_public boolean not null default true, -- NEVER store secrets here, even when false
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger site_settings_set_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

alter table public.site_settings enable row level security;
create policy site_settings_public_read on public.site_settings
  for select to anon, authenticated using (is_public);
create policy site_settings_admin_all on public.site_settings
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

revoke all on public.site_settings from public, anon, authenticated;
grant select on public.site_settings to anon;
grant select, insert, update, delete on public.site_settings to authenticated;

-- ---------- services ----------
create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  sort_order integer not null default 0,
  title jsonb not null check (public.is_valid_i18n(title)),
  summary jsonb not null default '{}'::jsonb check (public.is_valid_i18n(summary)),
  description jsonb not null default '{}'::jsonb check (public.is_valid_i18n(description)),
  icon text check (icon is null or icon ~ '^[a-z0-9-]{1,50}$'),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint services_published_title_complete check (not is_published or public.i18n_complete(title))
);
create index services_published_sort_idx on public.services (sort_order) where is_published;
create trigger services_set_updated_at before update on public.services
  for each row execute function public.set_updated_at();

alter table public.services enable row level security;
create policy services_public_read on public.services
  for select to anon, authenticated using (is_published);
create policy services_admin_all on public.services
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

revoke all on public.services from public, anon, authenticated;
grant select on public.services to anon;
grant select, insert, update, delete on public.services to authenticated;

-- ---------- categories ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  name jsonb not null check (public.is_valid_i18n(name)),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index categories_sort_idx on public.categories (sort_order);
create trigger categories_set_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

alter table public.categories enable row level security;
create policy categories_public_read on public.categories
  for select to anon, authenticated using (true);
create policy categories_admin_all on public.categories
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

revoke all on public.categories from public, anon, authenticated;
grant select on public.categories to anon;
grant select, insert, update, delete on public.categories to authenticated;
