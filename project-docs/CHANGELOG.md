# ATRIA — CHANGELOG

Format: [Keep a Changelog](https://keepachangelog.com) style. Newest first. Each entry: date, phase, type (Added/Changed/Fixed/Removed/Security), files, and verification actually performed.

## [Unreleased]
### Changed — Phase 7 visual identity (2026-12-22)
- Draft logo A, brand SVGs, favicon, dark theme for public site and admin. Removed unused `design-system.css` and leftover `src/admin/AdminReserved.tsx`.
- Verified: typecheck, lint, build; unit 5 and 6; browser suites 4, 5, 6 in ar and en (MOCKED Supabase); no horizontal overflow on public routes in ar/fr/en at 375/768/1280. SQL/API suites not run.
### Added — Phase 7 brand groundwork
- Additive tokens, `src/styles/design-system.css` (not imported), `brand-previews/`.
- Verified: lint; unit 5/6; browser suites 4 (ar), 5 (ar,en), 6 (ar). Typecheck/build fail on pre-existing `src/admin/AdminReserved.tsx`; they pass with it moved aside. SQL/API suites not run (no database change).

## [0.6.0] — 2026-12-22 — Phase 6 (Admin Authentication & Dashboard Shell)
### Added
- **Admin login** `/admin/login` (email + password, Supabase Auth, anon key only). Client validation, translated errors (`invalid` / `rateLimited` / `network` / `server`), identical message for unknown email and wrong password, password field cleared after a failure, double-submit safe, busy state announced (`aria-busy`). No registration, no password-reset, no magic link: the app never calls `signUp`/OTP/OAuth.
- **Admin authorization** (`src/lib/auth/admin.ts`): access is granted only when (1) the Auth server confirms the session (`auth.getUser()`, not just the locally stored token) AND (2) the existing `is_admin()` RPC returns the literal `true`. A non-admin session is cleared from the browser and explained on the login page; a failed check (network/5xx) shows a "could not verify" screen with Retry / Sign out and grants nothing.
- **Session handling** (`src/admin/auth/AuthProvider.tsx`): restore from supabase-js storage, automatic refresh, re-verification on every access-token change and whenever the tab becomes visible again, "session expired" notice when a session dies while in the admin, cross-tab sign-out. Verification is bound to the access token it was made for (no stale grants).
- **Logout**: server-side revoke of all sessions (`signOut()` global scope), falling back to a local sign-out when the server is unreachable; "signed out" notice; Back button cannot reveal the dashboard.
- **Guard** `RequireAdmin` on all `/admin/*` routes except the login page; unauthenticated users → `/admin/login` (post-login redirect only to validated `/admin…` paths, `safeAdminPath`).
- **Dashboard shell** (`src/admin/layout/AdminLayout.tsx`): sidebar (off-canvas drawer < 64em with focus management, Escape, backdrop, closes on navigation/Back), header with signed-in email, logout, language switcher and "view website", dashboard home (welcome text + "planned sections", **no statistics or business data**), placeholder pages `/admin/portfolio` (Phase 7) and `/admin/content` (Phase 8) with no functionality, in-shell 404.
- **i18n**: ar (RTL) / fr / en (LTR). Admin strings live in `src/admin/i18n/*` (lazy chunk) so the public main bundle does not grow; the existing `I18nProvider`, `usePageTitle`, `Button`, `Logo`, tokens and form classes are reused. Language is a stored preference (`atria.admin.lang`, falls back to the public-site choice, then Arabic).
- Admin is a separate lazy chunk with its own CSS (`AdminApp-*.js` 20.3 kB / 6.97 kB gzip, `AdminApp-*.css` 5.7 kB); `<meta name="robots" content="noindex, nofollow">` while inside the admin.
- Tests: `tests/phase6/` (unit.mjs, run.mjs, mock.mjs, README.md) and `supabase/tests/api/admin_auth.test.ts` (wired into `run_api.sh`). Nothing added to package.json.
### Changed
- `src/app/AppRoutes.tsx`: `/admin/*` is lazy-loaded and is matched BEFORE the public route tree (see Fixed). `AdminReserved.tsx` removed (replaced by the real area).
- `src/lib/supabase/client.ts`: client created with `auth.detectSessionInUrl: false` (no OAuth/magic-link flow, so tokens in the URL are never trusted). No other client change.
- `src/i18n/locales/{ar,fr,en}.ts`: removed the two unused placeholder keys `admin.title/body`.
- Build output: the Supabase client moved from the `data` chunk into a shared `client-*.js` chunk (used by `data` and the admin chunk). Main JS 328.80 → 328.88 kB (the only addition is the route check); main CSS unchanged (19.25 kB).
- `tests/phase5/run.mjs`: one assertion updated to look for the Supabase client in the `data` + `client` chunks (test-only change; Phase 5 behaviour unchanged).
### Fixed
- Routing hazard found by the Phase 6 tests: React Router ranks `/:lang/portfolio` above `/admin/*`, so `/admin/portfolio` (and `/admin/contact`, `/admin/services`…) would have been captured by the public language route and redirected to `/ar`. Admin paths are now checked before the public route tree.
### Security
- No `service_role`/secret key anywhere in the frontend (build scan in tests); only the anon key + the user's own JWT. No migrations, no RLS/grant change, no new dependency. The UI guard is a convenience; the boundary is `is_admin()` + RLS (verified on real PostgreSQL).
### Not changed
- Public website, Phase 2 schema, Phases 7–10.
### Verification (executed 2026-12-22)
- `npm run typecheck` / `npm run lint` / `npm run build` → passed.
- MOCKED: `tests/phase6/unit.mjs` → 56/56 · `tests/phase6/run.mjs` (real headless Chromium 158, production builds, MOCKED Supabase Auth) → 353/353 (ar/fr/en). Mutation check: 5 injected security bugs (guard open when signed out, `is_admin` result ignored, logout not signing out, verification not bound to token, local session trusted without Auth server) → all caught.
- REAL local PostgreSQL 16 + PostgREST 12.2.3 (Supabase STUB, no real Supabase): `supabase/tests/run_local.sh` → 81/81 · `supabase/tests/api/run_api.sh` → 30/30 + new admin_auth 20/20.
- Regression: Phase 4 `run.mjs` 410/410 · Phase 5 `unit.mjs` 61/61, `run.mjs` 461/461.
- NOT executed: anything against a real Supabase project.

## [0.5.0] — 2026-12-21 — Phase 5 (Contact & Conversion)
### Added
- Contact page (`ContactPage.tsx`) with a real form (`components/ContactForm.tsx`): full name, email, phone (optional), service (optional), message; client validation mirroring the `inquiries` constraints; per-field translated errors (`aria-invalid`/`aria-describedby`, focus moves to the first invalid field); sending / success / error states; success panel receives focus; "send another message" resets.
- Duplicate-submit guard (`hooks/useInquirySubmit.ts`): ref lock (works within the same tick, not only via the disabled button); success stays locked until reset; failures unlock for retry.
- Honeypot field `website` (off-screen, `aria-hidden`, `tabindex=-1`, `autocomplete=off`). When filled the visitor sees the normal success message but NOTHING is sent. No timers, no client-side rate limit, no external service, no dependency.
- Supabase integration through the EXISTING `submitInquiry` (insert only, no `.select()`), reached via the lazy `data` chunk: `sendInquiry()` in `src/public/data.ts` classifies the outcome (`unavailable` / `rateLimited` P0001 / `invalid` 23514 / `network` / `server`) so the form shows a specific translated message. `submitInquiry`/`errors.ts` were NOT changed.
- WhatsApp + email CTAs (`components/ContactChannels.tsx`, `contact.ts#readContactChannels`) from the existing public settings `contact_whatsapp` / `contact_email`; shown on the Contact page and in the footer; each is hidden when its setting is empty/invalid. WhatsApp → `https://wa.me/<digits>` (international digits only; local numbers without country code are rejected), `target=_blank rel="noopener noreferrer"`; email → `mailto:` (addresses containing `? & # , ; % < > " '` are rejected).
- Service inquiry pathway: `?service=<services.slug>` preselects the service (value = slug = `inquiries.service_key`); unknown values are ignored; the visitor's own choice wins; the query survives the language switcher; DB-published extra services are offered too. Service cards on `/services` now link to `/:lang/contact?service=<slug>`.
- Site-wide: Portfolio page gained the existing `CtaBand` (it was the only public page without a closing CTA). Contact page has no extra CTA band.
- `ServiceView.slug`; icons `ChatIcon`, `MailIcon`, `CheckIcon`; token `--color-error` (#B91C1C, documented in BRAND.md); CSS block "Phase 5" in `components.css` (logical properties only).
- Translations ar/fr/en: `contact.*` (form, errors, states, channels), `seo.contact`, `common.opensInNewTab`. `PlaceholderNotice` is no longer used by Contact.
- Tests: `tests/phase5/` (unit.mjs, run.mjs, mock.mjs, README.md); nothing added to package.json.
### Decisions
- **No "subject" field**: the `inquiries` table has no subject column and migrations were out of scope; the service select + message cover the purpose.
- Email is required by the form (DB requires email OR phone; phone stays optional).
- When Supabase is not configured the form is replaced by a translated notice instead of a form that cannot send.
### Not changed
- No migrations, RLS, grants, storage, auth, dependencies, Admin, Phase 6+.
### Verification (executed)
- `npm run typecheck`, `npm run lint`, `npm run build` → passed (main JS 328.80 kB / 102.64 kB gzip, was 313.55; lazy `data` chunk 222.63 kB, unchanged in size class; CSS 19.23 kB). The main bundle contains no Supabase/PostgREST client code (checked in the test run).
- `tests/phase5/unit.mjs` → 61/61. `tests/phase5/run.mjs` (real Chromium, MOCKED Supabase) → 461/461 (see HANDOFF). Mutation check: 7 injected bugs, all detected.

## [0.4.0] — 2026-12-21 — Phase 4 (Portfolio)
### Added
- Portfolio page (`PortfolioPage.tsx`): published projects as cards (cover, category, title, clamped description), category filter (All + categories that have a visible project and a name in the current language; state in `?category=slug`, kept across language switches; unknown/empty slug → All), loading skeleton, empty, error + Retry states. Categories failing to load only hides the filter.
- Project details (`ProjectDetailsPage.tsx`): localized title, category, overview, challenge, solution, deliverables, technologies, client (only when the public view exposes it), safe external project link (http/https only), responsive image gallery (cover first, lazy, async decode, width/height when known, localized alt with title fallback, graceful placeholder on load failure), back link, CTA. Unknown/unpublished slug, unconfigured Supabase, or a project without a title in the current language → existing language-aware `NotFoundPage`. Network error → error notice + Retry (never a 404).
- Home: `FeaturedProjects` (first 3 published projects, link to Portfolio); renders nothing while loading, on error, when unconfigured or when there are no projects.
- `src/public/portfolio.ts` (pure view-model helpers, no Supabase import), `components/{ProjectCard,MediaImage,FeaturedProjects}.tsx`, `ExternalIcon`, CSS block "Phase 4" in `components.css` (existing tokens only, logical properties).
- `getImagesForProjects(ids)` in `src/lib/api/public.ts`: one `public_project_images` query for all cards (avoids one request per project). Same view, no schema change.
- `src/public/data.ts`: `fetchPortfolio`, `fetchProjectDetail`, `fetchCategories` (image URLs resolved with `publicImageUrl`; only `public_path` is used).
- Translations ar/fr/en: `seo.portfolio`, `portfolio.*`, `project.*`, `home.featuredHeading/viewAllProjects`.
- `tests/phase4/` browser test harness (Playwright + mocked REST; nothing added to package.json).
### Fixed (Phase 3 code defects found in review)
- `useRemoteData`: a loader returning `null` was reported as "unconfigured" (would have broken unknown slugs) and a changed `key` kept showing the previous result. Now `ready` with `null` is distinct; key change → loading; "not found" answers are not cached.
- Home showed the "draft copy" notice even when all services came from owner-published copy; now only when draft copy is displayed (same as Services).
- About: paragraph React keys were the text itself (duplicate paragraphs would collide).
- `ErrorNotice` gained an optional `body` (the default text talks about service defaults).
### Changed
- Removed unused `project.slugLabel/body` keys; Portfolio/Project placeholder notices are gone (Contact still uses `PlaceholderNotice`).
### Not changed
- No migrations, RLS, storage policies, dependencies, Admin/CMS, Phase 5+.
### Verification (executed)
- `npm run typecheck`, `npm run lint`, `npm run build` → passed (main JS 313.55 kB / 98.18 kB gzip, was 301.95; lazy `data` chunk 221.95 kB — Supabase still not in the main bundle; CSS 16.89 kB). See HANDOFF.md for the 410-check browser run and its limits.

## [0.3.0] — 2026-12-21 — Phase 3 (Public Pages)
### Added
- Real Home, Services, Solutions and About pages in ar/fr/en (`src/public/pages/{Home,Services,Solutions,About}Page.tsx`). Home: hero, services overview, "how we work" (Design/Build/Elevate), business types, closing CTA. Services: five services with summary, "may include" list and contact CTA. Solutions: six business types with relevant services. About: studio story, principles, approach, CTA.
- Components: `ServiceItem`, `FeatureGrid`, `CtaBand` (`src/public/components/`); `DraftNotice`/`DraftBadge`, `LoadingBlock`/`ErrorNotice` (`src/shared/ui/`).
- `src/shared/hooks/useSeo.ts`: per-language `<title>`, description, canonical, hreflang (ar/fr/en + x-default = ar) and basic Open Graph tags; tags are removed on unmount.
- Supabase integration with graceful fallback: `src/public/hooks/useRemoteData.ts` (loading/ready/error/unconfigured, session cache, retry), `src/public/data.ts` (lazy-loaded so the Supabase client is NOT in the main bundle), `src/public/services.ts` (merges published `services` rows over default copy per language; optional `about_text` setting; no cross-language fallback).
- Translations: new `seo`, `common` (draft/loading/error), `home`, `services.details`, `solutions.details`, `about` keys in `src/i18n/locales/{en,fr,ar}.ts` (typed against `en`).
- CSS for the new blocks in `src/styles/components.css` (logical properties only, existing tokens only; no new tokens).
### Changed
- `src/public/content.ts`: added pillar/principle/approach keys, `SERVICE_SLUGS`, `SECTOR_SERVICES`.
- ROADMAP.md: Phase 3 status line.
### Content integrity
- ALL new marketing copy is DRAFT placeholder text needing owner review. It is marked in the UI (`DraftNotice` / `DraftBadge`, `data-placeholder="copy"` attribute) and disappears per service as soon as the owner publishes a service with a summary/description for that language. The About story is an explicit placeholder unless the public `about_text` setting (`{"ar","fr","en"}` JSON) exists for the language. No clients, testimonials, statistics, projects, results or contact details were added; the pages show no phone/email/WhatsApp.
### Not changed (by design)
- No migrations/schema, auth, RLS or storage changes; no new dependencies; Portfolio, Contact, Admin, CMS untouched (Home has no "featured projects" block: it depends on Phase 4).
### Verification (executed)
- `npm run typecheck` → passed. `npm run lint` → passed. `npm run build` → passed (main JS 302 kB / 95 kB gzip; lazy `data` chunk 221 kB / 57 kB gzip; CSS 13.7 kB). See HANDOFF.md for the runtime/axe results (243/243 jsdom checks, axe 0 violations on 12 page×language combinations) and what was NOT tested.

## [0.2.0] — 2026-12-20 — Phase 2 (Supabase Schema & Security)
### Added
- `supabase/migrations/` (7 ordered files): tables `admin_users`, `site_settings`, `services`, `categories`, `projects`, `project_images`, `inquiries`; constraints, indexes, timestamps, multilingual jsonb validation; RLS on all tables; `is_admin()` (SECURITY DEFINER, fixed search_path); single-admin unique index; public views `public_projects` / `public_project_images`; storage buckets `project-media-public` / `project-media-private` + policies; structural seed (5 unpublished services, 2 empty contact settings).
- `src/lib/supabase/` (client with env validation and service-role-key rejection, hand-maintained `database.types.ts`), `src/lib/api/` (typed public reads, `submitInquiry`, `localize`, `ApiError`), `src/vite-env.d.ts`.
- `supabase/tests/` (Supabase stub, 81 SQL RLS checks, local runner; API integration test through PostgREST).
- `project-docs/SUPABASE_SETUP.md`.
- Dependency: `@supabase/supabase-js`.
### Changed
- ARCHITECTURE.md (storage design with `public_path`, Phase 2 notes), ROADMAP.md, eslint ignores `supabase/tests/api`.
### Verification (executed)
- Local PostgreSQL 16 + Supabase stub: 81/81 SQL checks; mutation check (deliberately weakened policies → 7 expected failures). API layer via real PostgREST v16.8: 30/30. typecheck, lint, build: see HANDOFF.md.
### Not verified
- Nothing was run against a real Supabase project (no credentials/access). Manual steps: SUPABASE_SETUP.md §6.

## [0.1.0] — 2026-12-20 — Phase 1 (Foundation)
### Added
- Vite + React 19 + TypeScript app, ESLint flat config, `.env.example` (placeholders), `.gitignore`, `public/_redirects` (SPA fallback), README.
- React Router: `/` → `/ar`, `/:lang/*` (home, services, solutions, portfolio, portfolio/:slug, about, contact, 404), reserved `/admin/*`.
- In-house typed i18n (ar default, fr, en), `<html lang dir>` handling, language switcher preserving route, explicit-choice persistence.
- Design system: tokens, base styles, Button/ButtonLink, Container, PageHeader, PlaceholderNotice, temporary wordmark; header, footer, responsive mobile nav.
- Self-hosted fonts via `@fontsource` (Montserrat latin; IBM Plex Sans Arabic arabic).
### Changed
- BRAND.md: Arabic font confirmed; derived tokens + tagline translations documented.
- ARCHITECTURE.md: inquiries table, private client names, separate public/private storage buckets, Phase 1 notes.
- ROADMAP.md: Phase 1 status, resolved decisions.
### Verification (executed)
- `npm run typecheck`, `npm run lint`, `npm run build` → passed. jsdom runtime script (108 checks) → 108/108 passed. See HANDOFF.md.

## [0.0.0] — 2026-12-20 — Phase 0
### Added
- project-docs/PROJECT.md, BRAND.md, ARCHITECTURE.md, ROADMAP.md, HANDOFF.md, CHANGELOG.md.
### Notes
- Documentation only. No application code, dependencies, migrations, or deployment changes.
- Verification: none applicable (no code).

## Entry Template
```
## [x.y.z] — YYYY-MM-DD — Phase N
### Added / Changed / Fixed / Removed / Security
- description (files)
### Verification
- command → result (only if executed)
```

## Phase 7.1: visual redesign, first pass (pending owner approval)

- New layer `src/styles/studio.css`; home page recomposed (brand-board hero, service index, stepped Design/Build/Elevate, sector list).
- Other public pages, header and footer restyled through CSS only. Colors, fonts and logo unchanged.
- Open: no visual/browser check at 375/768/1280/1440 or RTL; bespoke layouts for Solutions, About, Portfolio and Contact; admin restyle.
- Pre-existing: delete `src/admin/AdminReserved.tsx` (listed in DELETED_FILES.txt); it breaks typecheck.

## Phase 7.1: homepage rebuilt (pending owner approval)

- New hero, brand-study showcase, service rows, stepped process (`home.css`, `Showcase.tsx`); old hero rules removed.
- Removed dead `src/admin/AdminReserved.tsx`, which made `npm run build` fail.

## Phase 7.2: design system cleanup (pending owner approval)

- `theme.css` and `studio.css` merged into `components.css`; unused `design-system.css` removed.
- New type scale and section spacing tokens in `tokens.css`; buttons no longer pill-shaped.
- Note: earlier entries that mention the removed files are historical.
