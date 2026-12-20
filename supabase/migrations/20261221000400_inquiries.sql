-- ATRIA Phase 2 / 04 — inquiries (contact form messages)
-- Visitors may INSERT only. They can never read, update or delete.

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 200),
  email text check (email is null or (length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$')),
  phone text check (phone is null or phone ~ '^[0-9+()./[:space:]-]{5,30}$'),
  service_key text check (service_key is null or (service_key ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(service_key) <= 100)),
  message text not null check (length(btrim(message)) between 1 and 5000),
  lang text not null check (lang in ('ar', 'fr', 'en')),
  status text not null default 'new' check (status in ('new', 'read', 'archived')),
  created_at timestamptz not null default now(),
  constraint inquiries_has_contact check (email is not null or phone is not null)
);
create index inquiries_created_idx on public.inquiries (created_at desc);
create index inquiries_status_idx on public.inquiries (status, created_at desc);

-- Coarse GLOBAL flood guard (protects the free-tier database): max 30 inserts per minute overall.
-- Trade-off: a flood can temporarily block the form for everyone; per-visitor spam protection
-- (honeypot / captcha) is added in Phase 5.
create or replace function public.inquiries_throttle()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.inquiries where created_at > now() - interval '1 minute') >= 30 then
    raise exception 'inquiries rate limit exceeded' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function public.inquiries_throttle() from public, anon, authenticated;
create trigger inquiries_throttle before insert on public.inquiries
  for each row execute function public.inquiries_throttle();

alter table public.inquiries enable row level security;

create policy inquiries_public_insert on public.inquiries
  for insert to anon, authenticated with check (true);
create policy inquiries_admin_select on public.inquiries
  for select to authenticated using ((select public.is_admin()));
create policy inquiries_admin_update on public.inquiries
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy inquiries_admin_delete on public.inquiries
  for delete to authenticated using ((select public.is_admin()));

revoke all on public.inquiries from public, anon, authenticated;
-- Column-level INSERT: visitors cannot set id, status or created_at.
grant insert (name, email, phone, service_key, message, lang) on public.inquiries to anon, authenticated;
grant select, delete on public.inquiries to authenticated;
grant update (status) on public.inquiries to authenticated; -- admin can only change status
