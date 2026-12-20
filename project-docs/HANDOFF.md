# ATRIA — HANDOFF (self-contained)

## Project in One Paragraph
ATRIA Digital & Creative Studio: premium multilingual (ar default RTL, fr, en) studio website. React + Vite + TypeScript, Supabase (DB/Auth/Storage, RLS) as CMS for ONE admin, Netlify hosting. Built in independent phases by different Claude accounts. Read project-docs/PROJECT.md, BRAND.md, ARCHITECTURE.md, ROADMAP.md, SUPABASE_SETUP.md first. Repo: CUBE-777/ATRIA.

## Current Status
- Phase 0 (docs) COMPLETE · Phase 1 (foundation) COMPLETE · **Phase 2 (Supabase schema & security) COMPLETE (2026-12-20) — verified on a LOCAL PostgreSQL, NOT on a real Supabase project.**
- Next: Phase 3 — Public Pages. Not started.

## Phase 2 — What Exists
- `supabase/migrations/` — 7 ordered SQL files (see ARCHITECTURE.md §13). Tables: admin_users, site_settings, services, categories, projects, project_images, inquiries. RLS on all. `is_admin()` SECURITY DEFINER + fixed search_path. Single-admin unique index. Views `public_projects`, `public_project_images`. Buckets `project-media-public` / `project-media-private` + policies. Seed: 5 unpublished services (titles), 2 empty contact settings (`contact_whatsapp`, `contact_email` = JSON null). NO fake projects/clients/categories.
- `src/lib/supabase/client.ts` — `getSupabase()` (lazy; throws `SupabaseConfigError` if env missing/placeholder; rejects service-role/secret keys), `readSupabaseConfig`, `isSupabaseConfigured`. `database.types.ts` — hand-maintained types.
- `src/lib/api/` — `getPublishedProjects`, `getPublishedProjectBySlug`, `getProjectImages`, `getCategories`, `getPublishedServices`, `getPublicSettings`, `publicImageUrl`, `submitInquiry` (insert-only, no `.select()`), `localize` (no cross-language fallback), `ApiError` (`isRateLimited`, `isValidation`). Each takes an optional client for testing.
- `supabase/tests/` — `00_supabase_stub.sql`, `rls_tests.sql`, `run_local.sh`, `api/` (PostgREST integration). `project-docs/SUPABASE_SETUP.md` — owner setup + manual verification.
- Public pages were NOT changed and are NOT wired to Supabase yet (Phases 3–5). The app does not need env vars to run.

## Dependencies Added (Phase 2)
`@supabase/supabase-js` only. Test tooling (tsx, jsdom, PostgREST binary, PostgreSQL) used with `--no-save`/outside the repo.

## Commands Executed and Actual Results
- `npm run typecheck` → passed. `npm run lint` → passed. `npm run build` → passed (JS 274 kB / 87 kB gzip — unchanged, Supabase code is not imported by pages yet).
- PostgreSQL 16.16 (apt) + Supabase STUB: all migrations applied cleanly in order. `supabase/tests/run_local.sh` → **81/81 passed** (anon, authenticated non-admin, admin, storage policies, constraints, flood guard, structure/seed checks).
- Mutation check (deliberately leaked projects/inquiries to anon and weakened the public-bucket policy in a scratch DB) → 7 expected FAILs, proving the tests detect regressions.
- `supabase/tests/api/run_api.sh` (typed API layer through real PostgREST v16.8 against the migrated DB, with locally signed test JWTs) → **30/30 passed** (public reads, hidden private fields, 42501 on direct table access, inquiry insert/validation/RLS, admin reads, flood guard surfaced as `ApiError.isRateLimited`).
- Phase 1 UI regression script (jsdom) → 108/108 passed. Secrets scan → none. `.env.example` placeholders only.

## NOT Verified (be honest)
- Nothing ran against a REAL Supabase project: real Auth (sign-up disabled, user creation), real Storage API/policies on `storage.objects` (stubbed locally), dashboard Security Advisor, GoTrue JWT claims, real `anon`/`authenticated` default grants. Owner must follow SUPABASE_SETUP.md §3–§6 and record results here.
- Local stub = vanilla Postgres, not Supabase's exact `auth`/`storage` schemas.
- Git push from this environment is not possible (no credentials); changes are committed locally on `main`.

## Known Issues / Decisions
- Hand-maintained DB types (keep in sync with migrations).
- `public_projects`/`public_project_images` are intentional definer views (Security Advisor warns).
- Public-bucket copies stay URL-reachable until cleanup; Phase 7 MUST delete copies and null `public_path` on unpublish/delete.
- Global flood guard: 30 inquiries/minute total (can be abused to block the form); add honeypot/captcha in Phase 5.
- `inquiries` insert must not use `.select()`/RETURNING (visitors cannot read rows).
- Seeded service titles in ar/fr are the same proposals used in the UI (owner review).
- Tagline translations and logo remain open from Phase 1.

## Hard Constraints (unchanged)
Arabic default; real portfolio content only; never invent contact data/clients/projects; no service-role key in frontend/repo; RLS on all tables; minimal dependencies; free-tier compatible; never claim a test passed unless executed; do only your phase; update HANDOFF.md + CHANGELOG.md.

## EXACT NEXT STEP
1. Owner: complete SUPABASE_SETUP.md on a real project (migrations, sign-ups off, create admin, manual tests) and add the real results to this file.
2. Then start **Phase 3 — Public Pages (static/service content)** per ROADMAP.md: Home, Services, Solutions, About with full ar/fr/en copy (owner-provided), per-language SEO metadata, loading/empty/error states; services/settings may use `src/lib/api` with graceful fallback when Supabase is not configured. Do not begin Phase 4.
