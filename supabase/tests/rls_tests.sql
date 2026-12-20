-- ATRIA Phase 2 — RLS / security tests. Run AFTER 00_supabase_stub.sql (local only) + all migrations.
-- Fixtures use obviously-fake test data inside a scratch database; nothing here ships to production.
\set ON_ERROR_STOP on
\o /dev/null
create schema testing;
create table testing.results (id bigint generated always as identity primary key, name text not null, ok boolean not null, detail text);
create function testing.expect(nm text, cond boolean, detail text default null) returns void language sql as
  $$ insert into testing.results (name, ok, detail) values (nm, coalesce(cond, false), detail) $$;
create function testing.q(sql text) returns text language plpgsql as
  $$ declare v text; begin execute sql into v; return v; exception when others then return 'err:' || sqlstate; end $$;
create function testing.dml(sql text) returns text language plpgsql as
  $$ declare n bigint; begin execute sql; get diagnostics n = row_count; return 'ok:' || n; exception when others then return 'err:' || sqlstate; end $$;
grant usage on schema testing to public;
grant execute on all functions in schema testing to public;
grant insert on testing.results to public;

-- ===== A. Structure / seed state straight after migrations (superuser) =====
select testing.expect('A1 RLS enabled on all 7 tables',
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
     and c.relname in ('admin_users','site_settings','services','categories','projects','project_images','inquiries')) = 7);
select testing.expect('A2 no public table lacks RLS',
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity) = 0);
select testing.expect('A3 is_admin is SECURITY DEFINER with fixed empty search_path',
  (select prosecdef and coalesce(proconfig @> array['search_path=""'], false) from pg_proc where proname = 'is_admin' and pronamespace = 'public'::regnamespace));
select testing.expect('A4 all public functions have fixed search_path',
  (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and not coalesce(proconfig::text like '%search_path%', false)) = 0);
select testing.expect('A5 internal trigger functions not executable by anon/authenticated',
  not has_function_privilege('anon', 'public.inquiries_throttle()', 'execute')
  and not has_function_privilege('authenticated', 'public.inquiries_throttle()', 'execute')
  and not has_function_privilege('anon', 'public.set_updated_at()', 'execute')
  and not has_function_privilege('anon', 'public.projects_set_published_at()', 'execute'));
select testing.expect('A6 seed: no projects, categories, images or inquiries exist',
  (select count(*) from public.projects) + (select count(*) from public.categories)
  + (select count(*) from public.project_images) + (select count(*) from public.inquiries) = 0);
select testing.expect('A7 seed: 5 services, all unpublished',
  (select count(*) from public.services) = 5 and (select count(*) from public.services where is_published) = 0);
select testing.expect('A8 seed: contact settings exist and are empty (JSON null)',
  (select count(*) from public.site_settings where key in ('contact_whatsapp','contact_email') and value = 'null'::jsonb) = 2);
select testing.expect('A9 buckets: public=true for public bucket, false for private',
  (select public from storage.buckets where id = 'project-media-public') is true
  and (select public from storage.buckets where id = 'project-media-private') is false);
select testing.expect('A10 public views expose no private columns',
  (select count(*) from information_schema.columns where table_schema = 'public'
   and table_name in ('public_projects','public_project_images')
   and column_name in ('status','client_publishable','storage_path','category_id_private')) = 0);

-- ===== Fixtures (superuser, scratch DB only) =====
insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-0000000000a1', 'admin@example.test'),
  ('00000000-0000-4000-8000-0000000000b2', 'other@example.test');
insert into public.admin_users (user_id) values ('00000000-0000-4000-8000-0000000000a1');
select testing.expect('B1 single-admin rule: second admin_users row rejected (23505)',
  testing.dml($$insert into public.admin_users (user_id) values ('00000000-0000-4000-8000-0000000000b2')$$) = 'err:23505');

insert into public.categories (id, slug, name) values
  ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'test-category', '{"ar":"a","fr":"f","en":"e"}');
insert into public.projects (id, slug, category_id, title, description, client_name, client_publishable, status) values
  ('11111111-1111-4111-8111-111111111111', 'draft-project', null, '{"en":"Draft"}', '{}', 'Secret Client', false, 'draft'),
  ('22222222-2222-4222-8222-222222222222', 'published-private-client', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '{"ar":"a","fr":"f","en":"e"}', '{"ar":"a","fr":"f","en":"e"}', 'Hidden Client', false, 'published'),
  ('33333333-3333-4333-8333-333333333333', 'published-public-client', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', '{"ar":"a","fr":"f","en":"e"}', '{"ar":"a","fr":"f","en":"e"}', 'Public Client', true, 'published');
insert into public.project_images (id, project_id, storage_path, public_path) values
  ('aaaaaaa1-aaaa-4aaa-8aaa-aaaaaaaaaaa1', '22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222/a.webp', '22222222-2222-4222-8222-222222222222/a.webp'),
  ('aaaaaaa2-aaaa-4aaa-8aaa-aaaaaaaaaaa2', '22222222-2222-4222-8222-222222222222', '22222222-2222-4222-8222-222222222222/b.webp', null),
  ('aaaaaaa3-aaaa-4aaa-8aaa-aaaaaaaaaaa3', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111/d1.webp', null),
  ('aaaaaaa4-aaaa-4aaa-8aaa-aaaaaaaaaaa4', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111/d2.webp', '11111111-1111-4111-8111-111111111111/d2.webp');
update public.projects set cover_image_id = 'aaaaaaa1-aaaa-4aaa-8aaa-aaaaaaaaaaa1' where id = '22222222-2222-4222-8222-222222222222';
insert into public.services (slug, title, is_published) values ('test-service', '{"ar":"a","fr":"f","en":"e"}', true);
insert into public.site_settings (key, value, is_public) values ('test_private', '"x"', false), ('test_public', '"y"', true);

select testing.expect('B2 published_at set by trigger on published rows; null on drafts',
  (select count(*) from public.projects where status = 'published' and published_at is not null) = 2
  and (select published_at from public.projects where slug = 'draft-project') is null);
select testing.expect('B3 cover image from ANOTHER project rejected (23503)',
  testing.dml($$update public.projects set cover_image_id = 'aaaaaaa3-aaaa-4aaa-8aaa-aaaaaaaaaaa3' where id = '33333333-3333-4333-8333-333333333333'$$) = 'err:23503');
select testing.expect('B4 client_publishable=true without client_name rejected (23514)',
  testing.dml($$update public.projects set client_name = null where id = '33333333-3333-4333-8333-333333333333'$$) = 'err:23514');
select testing.expect('B5 publishing without category/complete i18n rejected (23514)',
  testing.dml($$update public.projects set status = 'published' where id = '11111111-1111-4111-8111-111111111111'$$) = 'err:23514');
select testing.expect('B6 invalid i18n key rejected (23514)',
  testing.dml($$insert into public.services (slug, title) values ('bad-lang', '{"de":"x"}')$$) = 'err:23514');
select testing.expect('B7 non-string i18n value rejected (23514)',
  testing.dml($$insert into public.services (slug, title) values ('bad-val', '{"en":5}')$$) = 'err:23514');
select testing.expect('B8 invalid slug rejected (23514)',
  testing.dml($$insert into public.categories (slug, name) values ('Bad Slug', '{"en":"x"}')$$) = 'err:23514');
select testing.expect('B9 deliverables list validated (23514 for non-array)',
  testing.dml($$update public.projects set deliverables = '{"en":"not-an-array"}' where id = '11111111-1111-4111-8111-111111111111'$$) = 'err:23514');
select testing.expect('B10 deliverables valid list accepted',
  testing.dml($$update public.projects set deliverables = '{"en":["Logo","Cards"]}' where id = '11111111-1111-4111-8111-111111111111'$$) = 'ok:1');

-- ===== C. ANON =====
set role anon;
select testing.expect('C1 anon cannot SELECT projects (42501)', testing.q('select count(*) from public.projects') = 'err:42501');
select testing.expect('C2 anon cannot SELECT project_images (42501)', testing.q('select count(*) from public.project_images') = 'err:42501');
select testing.expect('C3 anon cannot SELECT admin_users (42501)', testing.q('select count(*) from public.admin_users') = 'err:42501');
select testing.expect('C4 anon cannot SELECT inquiries (42501)', testing.q('select count(*) from public.inquiries') = 'err:42501');
select testing.expect('C5 anon cannot UPDATE inquiries (42501)', testing.dml($$update public.inquiries set status = 'read'$$) = 'err:42501');
select testing.expect('C6 anon cannot DELETE inquiries (42501)', testing.dml('delete from public.inquiries') = 'err:42501');
select testing.expect('C7 anon cannot read client_name directly (42501)', testing.q('select client_name from public.projects limit 1') = 'err:42501');
select testing.expect('C8 anon sees only published services (1)', testing.q('select count(*) from public.services') = '1');
select testing.expect('C9 anon sees categories', testing.q('select count(*) from public.categories') = '1');
select testing.expect('C10 anon sees only public settings (contact_* + test_public = 3; test_private hidden)',
  testing.q('select count(*) from public.site_settings') = '3'
  and testing.q($$select count(*) from public.site_settings where key = 'test_private'$$) = '0');
select testing.expect('C11 public_projects returns only published (2); draft hidden',
  testing.q('select count(*) from public.public_projects') = '2'
  and testing.q($$select count(*) from public.public_projects where slug = 'draft-project'$$) = '0');
select testing.expect('C12 client_name hidden unless client_publishable',
  testing.q($$select client_name from public.public_projects where slug = 'published-private-client'$$) is null
  and testing.q($$select client_name from public.public_projects where slug = 'published-public-client'$$) = 'Public Client');
select testing.expect('C13 public_project_images: only published project + public_path set (1)',
  testing.q('select count(*) from public.public_project_images') = '1');
select testing.expect('C14 anon cannot read storage_path via public image view (42703)',
  testing.q('select storage_path from public.public_project_images') = 'err:42703');
select testing.expect('C15 anon cannot INSERT/UPDATE/DELETE projects',
  testing.dml($$insert into public.projects (slug, title) values ('hack-attempt', '{"en":"x"}')$$) = 'err:42501'
  and testing.dml($$update public.projects set status = 'draft'$$) = 'err:42501'
  and testing.dml('delete from public.projects') = 'err:42501');
select testing.expect('C16 anon cannot write services/categories/settings',
  testing.dml($$update public.services set is_published = true$$) = 'err:42501'
  and testing.dml($$insert into public.categories (slug, name) values ('x-cat', '{"en":"x"}')$$) = 'err:42501'
  and testing.dml($$update public.site_settings set value = '"hacked"'$$) = 'err:42501');
select testing.expect('C17 anon CAN insert a valid inquiry (ok:1)',
  testing.dml($$insert into public.inquiries (name, email, message, lang) values ('Test Visitor', 'visitor@example.test', 'Hello', 'en')$$) = 'ok:1');
select testing.expect('C18 anon inquiry without any contact rejected (23514)',
  testing.dml($$insert into public.inquiries (name, message, lang) values ('No Contact', 'Hello', 'en')$$) = 'err:23514');
select testing.expect('C19 anon cannot set status/id/created_at on insert (42501)',
  testing.dml($$insert into public.inquiries (name, email, message, lang, status) values ('X', 'x@example.test', 'm', 'en', 'archived')$$) = 'err:42501'
  and testing.dml($$insert into public.inquiries (id, name, email, message, lang) values (gen_random_uuid(), 'X', 'x@example.test', 'm', 'en')$$) = 'err:42501');
select testing.expect('C20 anon INSERT ... RETURNING is denied (cannot read back) (42501)',
  testing.q($$with r as (insert into public.inquiries (name, email, message, lang) values ('R', 'r@example.test', 'm', 'en') returning id) select count(*) from r$$) = 'err:42501');
select testing.expect('C21 anon bad email / lang / length rejected (23514)',
  testing.dml($$insert into public.inquiries (name, email, message, lang) values ('X', 'not-an-email', 'm', 'en')$$) = 'err:23514'
  and testing.dml($$insert into public.inquiries (name, email, message, lang) values ('X', 'x@example.test', 'm', 'de')$$) = 'err:23514'
  and testing.dml($$insert into public.inquiries (name, email, message, lang) values ('X', 'x@example.test', repeat('a', 5001), 'en')$$) = 'err:23514');
select testing.expect('C22 anon is_admin() = false', testing.q('select public.is_admin()') = 'false');
select testing.expect('C23 anon cannot call internal trigger functions (42501)',
  testing.q('select public.inquiries_throttle()') = 'err:42501');
reset role;

-- ===== D. AUTHENTICATED, NOT admin =====
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000b2', false);
set role authenticated;
select testing.expect('D1 non-admin sees 0 projects (RLS)', testing.q('select count(*) from public.projects') = '0');
select testing.expect('D2 non-admin sees 0 project_images', testing.q('select count(*) from public.project_images') = '0');
select testing.expect('D3 non-admin sees 0 inquiries', testing.q('select count(*) from public.inquiries') = '0');
select testing.expect('D4 non-admin sees 0 admin_users rows', testing.q('select count(*) from public.admin_users') = '0');
select testing.expect('D5 non-admin cannot insert project (42501)',
  testing.dml($$insert into public.projects (slug, title) values ('not-admin', '{"en":"x"}')$$) = 'err:42501');
select testing.expect('D6 non-admin update/delete affect 0 rows',
  testing.dml($$update public.projects set sort_order = 9$$) = 'ok:0'
  and testing.dml('delete from public.projects') = 'ok:0'
  and testing.dml($$update public.inquiries set status = 'read'$$) = 'ok:0');
select testing.expect('D7 non-admin cannot unpublish via services update (0 rows) nor write settings (42501 or 0)',
  testing.dml($$update public.services set is_published = false$$) = 'ok:0'
  and testing.dml($$insert into public.site_settings (key, value) values ('evil', '"x"')$$) = 'err:42501');
select testing.expect('D8 non-admin still reads public view (2)', testing.q('select count(*) from public.public_projects') = '2');
select testing.expect('D9 non-admin is_admin() = false', testing.q('select public.is_admin()') = 'false');
select testing.expect('D10 non-admin cannot add themselves to admin_users (42501)',
  testing.dml($$insert into public.admin_users (user_id) values ('00000000-0000-4000-8000-0000000000b2')$$) = 'err:42501');
reset role;

-- ===== E. ADMIN =====
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000a1', false);
set role authenticated;
select testing.expect('E1 admin is_admin() = true', testing.q('select public.is_admin()') = 'true');
select testing.expect('E2 admin sees all 3 projects incl. draft', testing.q('select count(*) from public.projects') = '3');
select testing.expect('E3 admin reads private client_name', testing.q($$select client_name from public.projects where slug = 'draft-project'$$) = 'Secret Client');
select testing.expect('E4 admin sees own admin_users row (1)', testing.q('select count(*) from public.admin_users') = '1');
select testing.expect('E5 admin cannot INSERT/DELETE admin_users via API (42501)',
  testing.dml($$insert into public.admin_users (user_id) values ('00000000-0000-4000-8000-0000000000b2')$$) = 'err:42501'
  and testing.dml('delete from public.admin_users') = 'err:42501');
select testing.expect('E6 admin reads inquiries (>=1)', testing.q('select count(*) from public.inquiries')::int >= 1);
select testing.expect('E7 admin can mark inquiry read (status only)',
  testing.dml($$update public.inquiries set status = 'read' where email = 'visitor@example.test'$$) = 'ok:1');
select testing.expect('E8 admin cannot edit inquiry message (42501)',
  testing.dml($$update public.inquiries set message = 'tampered'$$) = 'err:42501');
select testing.expect('E9 admin creates a draft project (ok:1)',
  testing.dml($$insert into public.projects (slug, title) values ('admin-draft', '{"en":"Admin draft"}')$$) = 'ok:1');
select testing.expect('E10 admin publish needs category + complete i18n (23514)',
  testing.dml($$update public.projects set status = 'published' where slug = 'admin-draft'$$) = 'err:23514');
select testing.expect('E11 admin publishes a complete project (ok:1) and published_at is set',
  testing.dml($$update public.projects set category_id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', title = '{"ar":"a","fr":"f","en":"e"}', description = '{"ar":"a","fr":"f","en":"e"}', status = 'published' where slug = 'admin-draft'$$) = 'ok:1'
  and testing.q($$select (published_at is not null)::text from public.projects where slug = 'admin-draft'$$) = 'true');
select testing.expect('E12 published project now visible in public view (3)', testing.q('select count(*) from public.public_projects') = '3');
select testing.expect('E13 admin unpublishes → published_at cleared and hidden from public view',
  testing.dml($$update public.projects set status = 'draft' where slug = 'admin-draft'$$) = 'ok:1'
  and testing.q($$select (published_at is null)::text from public.projects where slug = 'admin-draft'$$) = 'true'
  and testing.q('select count(*) from public.public_projects') = '2');
select testing.expect('E14 admin CRUD on services/categories/settings',
  testing.dml($$update public.services set sort_order = 99 where slug = 'design-branding'$$) = 'ok:1'
  and testing.dml($$insert into public.categories (slug, name) values ('second-category', '{"en":"x"}')$$) = 'ok:1'
  and testing.dml($$update public.site_settings set value = '"y2"' where key = 'test_public'$$) = 'ok:1');
select testing.expect('E15 deleting the cover image clears cover_image_id only (project survives)',
  testing.dml($$delete from public.project_images where id = 'aaaaaaa1-aaaa-4aaa-8aaa-aaaaaaaaaaa1'$$) = 'ok:1'
  and testing.q($$select (cover_image_id is null)::text from public.projects where slug = 'published-private-client'$$) = 'true');
select testing.expect('E16 admin deletes inquiry (ok:1)',
  testing.dml($$delete from public.inquiries where email = 'visitor@example.test'$$) = 'ok:1');
reset role;

-- ===== F. STORAGE policies =====
set role anon;
select testing.expect('F1 anon cannot upload to public bucket (42501)',
  testing.dml($$insert into storage.objects (bucket_id, name) values ('project-media-public', '22222222-2222-4222-8222-222222222222/x.webp')$$) = 'err:42501');
select testing.expect('F2 anon cannot upload to private bucket (42501)',
  testing.dml($$insert into storage.objects (bucket_id, name) values ('project-media-private', '11111111-1111-4111-8111-111111111111/x.webp')$$) = 'err:42501');
reset role;
insert into storage.objects (bucket_id, name) values
  ('project-media-private', '11111111-1111-4111-8111-111111111111/d1.webp'),
  ('project-media-public',  '22222222-2222-4222-8222-222222222222/a.webp');
set role anon;
select testing.expect('F3 anon cannot list private bucket objects (0 rows)', testing.q($$select count(*) from storage.objects where bucket_id = 'project-media-private'$$) = '0');
select testing.expect('F4 anon cannot enumerate public bucket via API (0 rows; public URL still serves files)', testing.q($$select count(*) from storage.objects where bucket_id = 'project-media-public'$$) = '0');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000b2', false);
set role authenticated;
select testing.expect('F5 non-admin cannot read/write private bucket',
  testing.q($$select count(*) from storage.objects where bucket_id = 'project-media-private'$$) = '0'
  and testing.dml($$insert into storage.objects (bucket_id, name) values ('project-media-private', '11111111-1111-4111-8111-111111111111/y.webp')$$) = 'err:42501');
select testing.expect('F6 non-admin cannot write public bucket (42501)',
  testing.dml($$insert into storage.objects (bucket_id, name) values ('project-media-public', '22222222-2222-4222-8222-222222222222/y.webp')$$) = 'err:42501');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000a1', false);
set role authenticated;
select testing.expect('F7 admin reads/writes private bucket',
  testing.q($$select count(*) from storage.objects where bucket_id = 'project-media-private'$$) = '1'
  and testing.dml($$insert into storage.objects (bucket_id, name) values ('project-media-private', '11111111-1111-4111-8111-111111111111/d3.webp')$$) = 'ok:1');
select testing.expect('F8 admin CAN write public bucket for a PUBLISHED project (ok:1)',
  testing.dml($$insert into storage.objects (bucket_id, name) values ('project-media-public', '33333333-3333-4333-8333-333333333333/p.webp')$$) = 'ok:1');
select testing.expect('F9 admin CANNOT write public bucket for a DRAFT project (42501)',
  testing.dml($$insert into storage.objects (bucket_id, name) values ('project-media-public', '11111111-1111-4111-8111-111111111111/leak.webp')$$) = 'err:42501');
select testing.expect('F10 admin CANNOT write public bucket under an unknown folder / root (42501)',
  testing.dml($$insert into storage.objects (bucket_id, name) values ('project-media-public', '99999999-9999-4999-8999-999999999999/z.webp')$$) = 'err:42501'
  and testing.dml($$insert into storage.objects (bucket_id, name) values ('project-media-public', 'loose.webp')$$) = 'err:42501');
select testing.expect('F11 admin can delete from public bucket',
  testing.dml($$delete from storage.objects where bucket_id = 'project-media-public' and name = '33333333-3333-4333-8333-333333333333/p.webp'$$) = 'ok:1');
reset role;

-- ===== G. Inquiry flood guard (superuser inserts 30 rows, then anon is throttled) =====
delete from public.inquiries;
insert into public.inquiries (name, email, message, lang)
  select 'Flood ' || g, 'flood' || g || '@example.test', 'x', 'en' from generate_series(1, 30) g;
set role anon;
select testing.expect('G1 anon insert blocked by global throttle (P0001)',
  testing.dml($$insert into public.inquiries (name, email, message, lang) values ('Late', 'late@example.test', 'm', 'en')$$) = 'err:P0001');
reset role;
delete from public.inquiries;

\o
select case when ok then 'PASS' else 'FAIL' end as result, name, coalesce(detail, '') as detail from testing.results order by id;
select count(*) filter (where ok) as passed, count(*) filter (where not ok) as failed, count(*) as total from testing.results;
