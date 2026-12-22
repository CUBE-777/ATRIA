#!/usr/bin/env bash
# LOCAL integration test of the typed API layer through the real PostgREST server against a scratch
# PostgreSQL (>=15) migrated with supabase/migrations + the Supabase STUB. Not a test of a real project.
# Needs: psql superuser access (PG* env vars), `openssl`, `curl`, `npx tsx` (install with
#   `npm i --no-save tsx`), and a PostgREST binary (https://github.com/PostgREST/postgrest/releases).
# Usage: POSTGREST_BIN=/path/to/postgrest supabase/tests/api/run_api.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
DB="${ATRIA_API_TEST_DB:-atria_api}"
BIN="${POSTGREST_BIN:-postgrest}"
SECRET="$(openssl rand -hex 32)" # random, test-only, never stored
cd "$ROOT"
psql -q -v ON_ERROR_STOP=1 -d postgres -c "drop database if exists ${DB}" -c "create database ${DB}"
psql -q -v ON_ERROR_STOP=1 -d "$DB" -f supabase/tests/00_supabase_stub.sql
for f in supabase/migrations/*.sql; do psql -q -v ON_ERROR_STOP=1 -d "$DB" -f "$f"; done
psql -q -v ON_ERROR_STOP=1 -d "$DB" <<'SQL'
do $$ begin if not exists (select 1 from pg_roles where rolname = 'authenticator') then create role authenticator login noinherit password 'authpw'; end if; end $$;
grant anon, authenticated to authenticator;
insert into auth.users (id,email) values ('00000000-0000-4000-8000-0000000000a1','admin@example.test'),('00000000-0000-4000-8000-0000000000b2','other@example.test');
insert into public.admin_users (user_id) values ('00000000-0000-4000-8000-0000000000a1');
insert into public.categories (id,slug,name) values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc','test-category','{"en":"e"}');
insert into public.projects (id,slug,category_id,title,description,client_name,client_publishable,status) values
 ('11111111-1111-4111-8111-111111111111','draft-project',null,'{"en":"Draft"}','{}','Secret Client',false,'draft'),
 ('22222222-2222-4222-8222-222222222222','pub-private-client','cccccccc-cccc-4ccc-8ccc-cccccccccccc','{"ar":"a","fr":"f","en":"e"}','{"ar":"a","fr":"f","en":"e"}','Hidden Client',false,'published');
insert into public.project_images (project_id,storage_path,public_path) values
 ('22222222-2222-4222-8222-222222222222','22222222-2222-4222-8222-222222222222/a.webp','22222222-2222-4222-8222-222222222222/a.webp'),
 ('22222222-2222-4222-8222-222222222222','22222222-2222-4222-8222-222222222222/b.webp',null),
 ('11111111-1111-4111-8111-111111111111','11111111-1111-4111-8111-111111111111/d.webp','11111111-1111-4111-8111-111111111111/d.webp');
insert into public.services (slug,title,is_published) values ('test-service','{"ar":"a","fr":"f","en":"e"}',true);
insert into public.site_settings (key,value,is_public) values ('test_private','"x"',false);
SQL
PGRST_DB_URI="postgres://authenticator:authpw@localhost:5432/${DB}" PGRST_DB_SCHEMAS=public PGRST_DB_ANON_ROLE=anon \
  PGRST_JWT_SECRET="$SECRET" PGRST_SERVER_PORT=3111 "$BIN" >/tmp/atria_pgrst.log 2>&1 &
PID=$!; trap 'kill $PID 2>/dev/null || true' EXIT
for _ in $(seq 1 30); do curl -s -o /dev/null http://localhost:3111/ && break; sleep 1; done
JWT_SECRET="$SECRET" npx tsx --tsconfig supabase/tests/api/tsconfig.json supabase/tests/api/api.test.ts
# Phase 6: admin authorization (is_admin(), RLS on admin_users, rejected JWTs). Auth endpoint is a local stand-in.
JWT_SECRET="$SECRET" npx tsx --tsconfig supabase/tests/api/tsconfig.json supabase/tests/api/admin_auth.test.ts
