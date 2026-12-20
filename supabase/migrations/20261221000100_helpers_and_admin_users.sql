-- ATRIA Phase 2 / 01 — helpers, admin_users, is_admin()
-- Applies to a Supabase Postgres (15+). No data is inserted here.

-- Defence in depth: new public tables must not be readable/writable by API roles by default.
-- Each migration grants back only what is needed.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;

-- ---------- generic helpers ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.set_updated_at() from public, anon, authenticated;

-- Multilingual text: {"ar": "...", "fr": "...", "en": "..."} (any subset of keys, string values).
create or replace function public.is_valid_i18n(j jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(j) = 'object'
    and not exists (
      select 1 from jsonb_each(j) as e(key, value)
      where e.key not in ('ar', 'fr', 'en')
         or jsonb_typeof(e.value) <> 'string'
         or length(e.value #>> '{}') > 20000
    );
$$;

-- Multilingual list: {"ar": ["..."], "fr": [...], "en": [...]} (<= 50 items, each <= 500 chars).
create or replace function public.is_valid_i18n_list(j jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(j) = 'object'
    and not exists (
      select 1 from jsonb_each(j) as e(key, value)
      where e.key not in ('ar', 'fr', 'en')
         or case
              when jsonb_typeof(e.value) = 'array' then
                jsonb_array_length(e.value) > 50
                or exists (
                  select 1 from jsonb_array_elements(e.value) as a(item)
                  where jsonb_typeof(a.item) <> 'string' or length(a.item #>> '{}') > 500
                )
              else true
            end
    );
$$;

-- True only when ar, fr AND en are all present and non-empty (required before publishing).
create or replace function public.i18n_complete(j jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    jsonb_typeof(j -> 'ar') = 'string' and btrim(j ->> 'ar') <> ''
    and jsonb_typeof(j -> 'fr') = 'string' and btrim(j ->> 'fr') <> ''
    and jsonb_typeof(j -> 'en') = 'string' and btrim(j ->> 'en') <> '',
    false
  );
$$;

grant execute on function public.is_valid_i18n(jsonb), public.is_valid_i18n_list(jsonb), public.i18n_complete(jsonb)
  to anon, authenticated;

-- ---------- admin_users (single administrator allow-list) ----------
create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
-- At most ONE row can ever exist (single administrator).
create unique index admin_users_single_row on public.admin_users ((true));

alter table public.admin_users enable row level security;

-- is_admin(): SECURITY DEFINER so it can read admin_users regardless of caller; fixed search_path.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users where user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- An authenticated user may only see their own allow-list row (lets the UI guard check membership).
-- No INSERT/UPDATE/DELETE policies or privileges: the admin row is created manually (see setup guide).
create policy admin_users_select_own on public.admin_users
  for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.admin_users from public, anon, authenticated;
grant select on public.admin_users to authenticated;
