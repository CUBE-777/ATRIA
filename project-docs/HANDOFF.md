# ATRIA — HANDOFF (self-contained)

## Project in One Paragraph
ATRIA Digital & Creative Studio: premium multilingual (ar default RTL, fr, en) studio website. React + Vite + TypeScript, Supabase (DB/Auth/Storage, RLS) as CMS for ONE admin, Netlify hosting. Built in independent phases by different Claude accounts. Read project-docs/PROJECT.md, BRAND.md, ARCHITECTURE.md, ROADMAP.md, SUPABASE_SETUP.md first. Repo: CUBE-777/ATRIA.

## Current Status
- Phase 0 (docs) COMPLETE · Phase 1 (foundation) COMPLETE · Phase 2 (Supabase schema & security) COMPLETE (2026-12-20) — verified on a LOCAL PostgreSQL, NOT on a real Supabase project · **Phase 3 (public pages) COMPLETE (2026-12-21) — all copy is DRAFT placeholder text awaiting owner review; visuals NOT checked in a real browser.**
- **Phase 4 (Portfolio) IMPLEMENTED (2026-12-21)** — tested in real headless Chromium against a MOCKED Supabase; NOT against a real Supabase project. Do not treat "only published projects are visible" as verified until the owner does the real-project check below.
- Next: Phase 5 — Contact & Conversion (Phase 4 done, pending owner verification).

## Phase 2 — What Exists
- `supabase/migrations/` — 7 ordered SQL files (see ARCHITECTURE.md §13). Tables: admin_users, site_settings, services, categories, projects, project_images, inquiries. RLS on all. `is_admin()` SECURITY DEFINER + fixed search_path. Single-admin unique index. Views `public_projects`, `public_project_images`. Buckets `project-media-public` / `project-media-private` + policies. Seed: 5 unpublished services (titles), 2 empty contact settings (`contact_whatsapp`, `contact_email` = JSON null). NO fake projects/clients/categories.
- `src/lib/supabase/client.ts` — `getSupabase()` (lazy; throws `SupabaseConfigError` if env missing/placeholder; rejects service-role/secret keys), `readSupabaseConfig`, `isSupabaseConfigured`. `database.types.ts` — hand-maintained types.
- `src/lib/api/` — `getPublishedProjects`, `getPublishedProjectBySlug`, `getProjectImages`, `getCategories`, `getPublishedServices`, `getPublicSettings`, `publicImageUrl`, `submitInquiry` (insert-only, no `.select()`), `localize` (no cross-language fallback), `ApiError` (`isRateLimited`, `isValidation`). Each takes an optional client for testing.
- `supabase/tests/` — `00_supabase_stub.sql`, `rls_tests.sql`, `run_local.sh`, `api/` (PostgREST integration). `project-docs/SUPABASE_SETUP.md` — owner setup + manual verification.
- Public pages are wired to `getPublishedServices` / `getPublicSettings` as of Phase 3 (Home, Services, About only); Portfolio/Contact are not (Phases 4–5). The app does not need env vars to run.

## Phase 3 — What Exists
- Pages: `src/public/pages/{Home,Services,Solutions,About}Page.tsx` (Portfolio, ProjectDetails, Contact, NotFound unchanged). Shared blocks: `src/public/components/{ServiceItem,FeatureGrid,CtaBand}.tsx`, `src/shared/ui/{DraftNotice,StatusNotice}.tsx`.
- Copy: `src/i18n/locales/{en,fr,ar}.ts` — new keys `seo.*`, `common.draft*/loading/error*/retry/discussService/relevantServices/includesHeading`, `home.*`, `services.details.*`, `solutions.details.*`, `about.*`. fr/ar are type-checked against the `en` shape. **Every new marketing sentence is draft copy written by the assistant, not owner-supplied: the owner must review/replace it (ar/fr especially).**
- Placeholder marking: `DraftNotice` / `DraftBadge` render a visible "draft copy" note and carry `data-placeholder="copy"` (search the DOM or code for it). Service cards show the badge until the owner publishes real copy for that service+language.
- SEO: `src/shared/hooks/useSeo.ts` (title, description, canonical, hreflang incl. x-default=ar, og:*), strings in `seo.*`. Client-rendered only; prerendering/sitemap/robots remain Phase 9. `index.html` deliberately has NO static description (it would be Arabic on fr/en pages).
- Data: `useServices` / `useSettings` (`src/public/hooks/useRemoteData.ts`). Env not set → "unconfigured" → default copy, no loading flash, Supabase chunk never downloaded. Env set → loading skeleton → published `services` rows override title/summary/description for the CURRENT language only (`localize`, no cross-language fallback; a row without summary/description keeps the draft default copy); unknown published slugs are appended; empty list → defaults; request failure or a privileged key → visible error notice with Retry + defaults still shown. `about_text` (public setting, JSON `{ar,fr,en}`, paragraphs split on blank lines) replaces the About story placeholder when present for the language. `hero_text` is NOT read. `about_text` is NOT seeded (Phase 8 admin will own it).
- Contact: pages only link to `/:lang/contact`; no phone/email/WhatsApp is displayed (Phase 5). Service preselect pathway is Phase 5 (links are plain, no query params).
- Bundle: the Supabase client lives in a lazy `data` chunk (`src/public/data.ts`); do not import `lib/api` or `lib/supabase` statically from pages/hooks or the main bundle grows by ~220 kB.

## Phase 4 — What Exists
- Routes: `/:lang/portfolio` (list + `?category=<slug>` filter), `/:lang/portfolio/:slug` (details; unknown slug → `NotFoundPage`). Home has a featured block (3 projects).
- Files: `src/public/pages/{Portfolio,ProjectDetails,Home}Page.tsx`, `src/public/components/{ProjectCard,MediaImage,FeaturedProjects}.tsx`, `src/public/portfolio.ts` (pure helpers), `src/public/data.ts` (lazy data layer), `src/public/hooks/useRemoteData.ts` (`usePortfolio`, `useCategories`, `useProjectDetail`), `src/lib/api/public.ts` (+`getImagesForProjects`), `src/shared/ui/{StatusNotice,icons}.tsx`, `src/styles/components.css`, `src/i18n/locales/*.ts`, `tests/phase4/*`, project-docs.
- Behaviour: data comes only from `public_projects`, `public_project_images`, `categories` (never `projects`/`project_images`/private bucket). No cross-language fallback: a project without a title in the current language is skipped (list) or 404 (details); missing description/challenge/solution/etc. hide that block; category chip hidden if no name in the language or no visible project. Cover = `cover_image_id` if it has a public copy, else first public image, else neutral block. Featured = first 3 in API order (sort_order, published_at desc), not a curated flag. Home block is silent on error (Portfolio owns the retry UI).
- Copy to review: new UI strings (`portfolio.*`, `project.*`, `home.featuredHeading`, `seo.portfolio`) are neutral labels written by the assistant — owner/native review of ar/fr wording advised. `portfolio.intro` was changed from "Real projects will be showcased here." to a neutral sentence. No studio story or marketing claims were added.
- `getImagesForProjects` is new (bulk `in` query on the existing view); it was NOT run through `supabase/tests/api` (no PostgREST/PostgreSQL here).

## Phase 4 — Commands Executed and Actual Results (2026-12-21)
- Baseline before changes: typecheck, lint, build passed (main JS 301.95 kB).
- After: `npm run typecheck` → passed · `npm run lint` → passed · `npm run build` → passed (main JS 313.55 kB / 98.18 kB gzip; `data` chunk 221.95 kB / 57.75 kB gzip; CSS 16.89 kB; no warnings).
- `tests/phase4/run.mjs` (README there): real headless Chromium 158 via Playwright, production builds served statically, Supabase REST + storage MOCKED at the network level with synthetic fixtures → **410/410 checks passed**. Covers ar/fr/en: listing counts, filters (incl. deep link, unknown/empty slug, kept across language switch, category without a French name hidden), covers/alt/lazy, broken-image placeholder, details content blocks, client/URL handling (`javascript:` URL not linked), gallery order/attributes, slug change without stale content, unknown slug → 404 without stale SEO tags, project without title in a language → 404, Home featured (3 cards, link, hidden when empty/error), loading/empty/error/retry states, Supabase-not-configured build (no data chunk requested, empty state, 404), only public views requested and private bucket never requested, language purity, `<html lang/dir>`, 1 h1/1 main, no console errors, RTL/LTR grid order and mirrored back arrow, 3/2/1 columns at 1280/768/375, no horizontal overflow for Home/Services/Solutions/About/Contact/Portfolio/Details/404 × ar/fr/en × 375/768/1280, and axe-core (all rules incl. colour contrast, run in a real browser) → 0 violations on 15 page/state combinations.
- Mutation check: deliberately injected bugs (filter ignored, cross-language title fallback, unsafe URL, no image-error fallback, stale state on slug change) were each detected (the stale-state one only after adding a dedicated check); source then restored.
- Screenshots were inspected by the assistant (ar 375/768/1280 for all pages; en/fr portfolio; en home). Two defects found and fixed: placeholder text not centred in cards; half-empty gallery row. No defects seen in the Phase 3 pages besides what is under Phase 3 fixes (CHANGELOG 0.4.0).

## Phase 4 — NOT Verified (be honest)
- **Real Supabase**: nothing ran against a real project. Owner must check: publish a project with all three languages + images in the public bucket → it appears; set it to draft/unpublish → it disappears from list, details (404) and Home; `client_name` appears only when `client_publishable`; the public image URL loads; a project whose images are not yet copied to the public bucket shows the placeholder, not a broken icon. The mock CANNOT prove RLS/view behaviour (Phase 2 SQL tests do, locally).
- Existing `supabase/tests` (SQL 81 + API 30) were NOT re-run in Phase 4 (no PostgreSQL/PostgREST here); Phase 4 changed no SQL.
- Fixtures are synthetic; real photos (aspect ratios, weight, WebP quality) not seen. Real Arabic/French project content not seen. No real device, Safari/Firefox, screen reader, keyboard-only session or Lighthouse run. Fonts rendered in Chromium only.
- A 404 for unknown slugs is client-rendered (HTTP 200 from Netlify SPA fallback); proper status codes/prerender/sitemap stay Phase 9. Project pages have no `noindex` on 404.
- No lightbox/zoom on gallery images (not requested).
- Mutation/test harness is not wired into CI or `package.json`.

## Phase 3 — Commands Executed and Actual Results (2026-12-21)
- `npm ci`, then baseline before changes: `typecheck`, `lint`, `build` → all passed.
- After changes: `npm run typecheck` → passed · `npm run lint` → passed · `npm run build` → passed (main JS 301.95 kB / 95.10 kB gzip, lazy data chunk 220.78 kB / 57.44 kB gzip, CSS 13.65 kB / 3.14 kB gzip; no chunk-size warning).
- Runtime harness (jsdom + React + real router, run outside the repo with esbuild/jsdom/axe-core installed in a scratch dir, NOT committed, nothing added to package.json): **243/243 checks passed**. It covers, for ar/fr/en × Home/Services/Solutions/About (12 combinations): `<html lang/dir>` (ar rtl, fr/en ltr), exactly one h1, header/main/footer landmarks, title + description + canonical + 4 hreflang + og:title per language, SEO tags removed when leaving the page, all in-page links keep the language prefix, placeholder copy is marked, language purity (no Latin letters in Arabic pages except the brand "ATRIA"; no Arabic letters in fr/en pages; no fr-only strings on en pages and vice versa), plus navigation via the header (4 routes + titles), language switching ar→fr→en→ar on `/services` (route kept, dir/lang/title updated, `aria-current`), CTA → Contact. Data states with a mocked fetch: owner copy per language for one service, no cross-language fallback for `about_text`, empty list, error + Retry recovery, loading skeleton + `role=status`, privileged key → error and zero requests.
- Mutation check: deliberately injecting a wrong SEO key and a Latin word into Arabic copy made 11 checks fail (then reverted → 243/243). Known weakness: the fr/en "foreign string" check is computed from the locale files themselves, so an English string copied into fr is not caught by that check (the Arabic/Latin and Arabic-letter checks do catch cross-script mixing).
- axe-core (jsdom, `color-contrast` rule disabled because jsdom has no layout/CSS): **0 violations on all 12 pages**, also 0 on the error state and the loading state. axe "incomplete" (needs a human): `landmark-one-main`, `page-has-heading-one` (verified separately by the harness: 1 main, 1 h1), `label-content-name-mismatch` (logo link: aria-label contains the visible text).
- Contrast computed by hand from the tokens (WCAG formula): body #0B0F14/#FFF 19.2:1; muted #475569 on #FFF 7.6:1 and on #F8FAFC 7.2:1; #FFF on #0B0F14 19.2:1; #94A3B8 on #0B0F14 7.5:1; #FFF on #2563EB 5.2:1 (hover #1D4ED8 6.7:1); #2563EB on #FFF 5.2:1 and on #F8FAFC 4.9:1 → all text pairs ≥ 4.5:1. The dashed `#94A3B8` border of notices/badges/placeholder boxes is 2.6:1 on white (below 3:1) — it is decorative (the text inside carries the meaning, same pattern as the Phase 1 notice) but a darker border could be chosen in Phase 9.
- CSS check: no physical left/right properties in `components.css` (logical properties only).

## Phase 3 — NOT Verified (be honest)
- **No real browser was used** (none available here): layout, spacing, responsive behaviour at mobile/tablet/desktop, fonts actually rendering (IBM Plex Sans Arabic / Montserrat), RTL visual mirroring of arrows, focus ring visibility, hover states, `:has()` focus outline on service tiles, skeleton animation and `prefers-reduced-motion` were NOT seen — only reasoned from CSS and checked structurally. Please open `/ar`, `/fr`, `/en` pages (services, solutions, about) at ~375px, ~768px and ~1280px before launch.
- axe colour-contrast was not run by a tool (computed by hand, see above). No Lighthouse run (Phase 9). No screen-reader or keyboard-only session; Tab order was not exercised manually.
- Real Supabase was NOT used: the data states were tested against a mocked `fetch` shaped like PostgREST responses, not a real project (Phase 2 caveat still applies).
- Arabic/French copy has not been reviewed by a native speaker or the owner.
- The deployed Netlify build, hreflang/canonical on a real domain (canonical uses `window.location.origin`), and indexing of client-rendered metadata were not tested.
- Git: the uploaded archive had no `.git`, `.gitignore` or `.env.example` (README/HANDOFF mention them from Phase 1) — they must exist in the real repo; nothing here pushed to GitHub.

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

## EXACT NEXT STEP (after Phase 4)
Owner: verify Phase 4 on the real Supabase project (checklist under "Phase 4 — NOT Verified"), then review ar/fr wording of the new labels. Then start **Phase 5 — Contact & Conversion** (do not start Phase 6+ unless assigned). Everything below is the pre-Phase-4 step list, kept for the owner items still open.

## (Previous) STEP
1. Owner: (a) complete SUPABASE_SETUP.md on a real project and record the real results here; (b) review/replace the DRAFT ar/fr/en copy from Phase 3 (search `data-placeholder` / the `*.details` and `about` keys) and supply the studio story (About) — either in `src/i18n/locales/*.ts` or later via the `about_text` setting / `services` rows; (c) open the four pages in a real browser at three widths and report visual issues.
2. Then start **Phase 4 — Portfolio (public)** per ROADMAP.md (needs P2 + P3, both done): list, category filter, details page, gallery, lazy images, empty state, unknown slug → 404. Reuse `useRemoteData`/`ErrorNotice`/`LoadingBlock`; keep the Supabase client behind the lazy `data` chunk. Add the Home "featured published projects" block in that phase (intentionally omitted in Phase 3). Do not begin Phase 5+ unless assigned.
