# Phase 6 tests (Admin Authentication & Dashboard Shell)

Three kinds of tests, **clearly separated by what they can prove**:

| Suite | Runs against | Proves | Does NOT prove |
|---|---|---|---|
| `unit.mjs` | **MOCKED** — fake clients returning real supabase-js error classes | outcome mapping of `src/lib/auth/admin.ts` (sign-in, verify, sign-out), `safeAdminPath` | anything about a real server |
| `run.mjs` | **MOCKED** Supabase Auth + `is_admin` RPC (`mock.mjs`), real headless Chromium, production builds | login/logout/session restore/guard/forged sessions/non-admin/expiry UI behaviour, ar/fr/en, RTL/LTR, responsive shell, axe, lazy loading, request audit | real GoTrue responses, real JWTs, real RLS, real CORS, a real Supabase project |
| `supabase/tests/api/admin_auth.test.ts` (+ `rls_tests.sql`) | **REAL PostgreSQL 16 + REAL PostgREST** with the Phase 2 migrations and the Supabase **STUB**; the Auth endpoint is a local stand-in | `is_admin()`, RLS on `admin_users`/`projects`/`inquiries` for admin/non-admin/anon, rejection of expired/forged/unsigned JWTs by PostgREST | a real Supabase project (real GoTrue, real `auth` schema, dashboard settings) |

**Nothing here was run against a real Supabase project.** See `project-docs/SUPABASE_SETUP.md` §6b for the manual check the owner must perform.

## Running the browser + unit suites
```bash
TOOLS=/some/scratch/dir && mkdir -p $TOOLS && (cd $TOOLS && npm init -y && npm i esbuild axe-core playwright-core @sparticuz/chromium)
npx vite build --outDir $TOOLS/dist-plain --emptyOutDir
VITE_SUPABASE_URL=https://mock.supabase.test VITE_SUPABASE_ANON_KEY=mock-anon-key npx vite build --outDir $TOOLS/dist-mock --emptyOutDir
ATRIA_TOOLS=$TOOLS node tests/phase6/unit.mjs
ATRIA_TOOLS=$TOOLS ATRIA_USE_SPARTICUZ=1 ATRIA_DIST_MOCK=$TOOLS/dist-mock ATRIA_DIST_PLAIN=$TOOLS/dist-plain ATRIA_SHOTS=$TOOLS/shots node tests/phase6/run.mjs
# optional: ATRIA_LANGS=en,ar to run a subset
```
`ATRIA_USE_SPARTICUZ=1` uses the Chromium bundled in the `@sparticuz/chromium` npm package (used because browser downloads were blocked in the authoring environment); with a normal Playwright install, drop it and use `playwright` instead of `playwright-core`. Ports 4821/4822 are used by the static servers.

## Running the real-PostgreSQL suites
```bash
PGUSER=<superuser> supabase/tests/run_local.sh                       # 81 SQL RLS checks
PGUSER=<superuser> POSTGREST_BIN=/path/to/postgrest supabase/tests/api/run_api.sh   # 30 API + 20 admin-auth checks (needs `npm i --no-save tsx`)
```
