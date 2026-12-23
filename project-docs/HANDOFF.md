# ATRIA — HANDOFF (self-contained)

## Project in One Paragraph
ATRIA Digital & Creative Studio: premium multilingual (ar default RTL, fr, en) studio website. React + Vite + TypeScript, Supabase (DB/Auth/Storage, RLS) as CMS for ONE admin, Netlify hosting. Built in independent phases by different Claude accounts. Read project-docs/PROJECT.md, BRAND.md, ARCHITECTURE.md, ROADMAP.md, SUPABASE_SETUP.md first. Repo: CUBE-777/ATRIA.

## Current Status
- Phase 0 (docs) COMPLETE · Phase 1 (foundation) COMPLETE · Phase 2 (Supabase schema & security) COMPLETE (2026-12-20) — verified on a LOCAL PostgreSQL, NOT on a real Supabase project · **Phase 3 (public pages) COMPLETE (2026-12-21) — all copy is DRAFT placeholder text awaiting owner review; visuals NOT checked in a real browser.**
- **Phase 4 (Portfolio) IMPLEMENTED (2026-12-21)** — tested in real headless Chromium against a MOCKED Supabase; NOT against a real Supabase project. Do not treat "only published projects are visible" as verified until the owner does the real-project check below.
- **Phase 5 (Contact & Conversion) IMPLEMENTED (2026-12-21)** — tested in real headless Chromium against a MOCKED Supabase; NOT against a real Supabase project (see "Phase 5 — NOT Verified").
- **Phase 6 (Admin Auth & Shell) IMPLEMENTED (2026-12-22)** — tested in real headless Chromium against a MOCKED Supabase Auth, and `is_admin()`/RLS tested on a real LOCAL PostgreSQL + PostgREST; NOT verified against a real Supabase project (see "Phase 6 — NOT Verified").
- Next: Phase 7 — Admin: Portfolio CMS (do not start unless assigned). Owner first: the real-project checks for Phases 4, 5 and 6.

## Phase 7 — Brand Identity (implemented 2026-12-22, awaiting owner approval)
See BRAND.md and CHANGELOG.md. Portfolio CMS is deferred. Not verified: French admin screens, Project Details with a real project screenshot, real devices, real Supabase. The brand-previews/ folder is kept for reference. Do not start Phase 8.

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

## Phase 6 — What Exists
- Routes: `/admin/login`; guarded `/admin` (dashboard), `/admin/portfolio` (placeholder, Phase 7), `/admin/content` (placeholder, Phase 8), any other `/admin/*` → in-shell 404. No register/reset/invite routes. `AppRoutes.tsx` checks `/admin` BEFORE the public tree (otherwise `/:lang/portfolio` would capture `/admin/portfolio`) and lazy-loads `src/admin/AdminApp.tsx` (own JS + CSS chunk).
- Auth: `src/lib/auth/admin.ts` (`signInWithPassword`, `verifyAdmin`, sign-out helpers; client injected), `src/admin/auth/{AuthContext.ts,AuthProvider.tsx,RequireAdmin.tsx}`. Access = Auth server confirms the user (`getUser`) AND `rpc('is_admin') === true`. Verification is keyed to the access token; re-run on refresh and when the tab becomes visible again. `not_admin`/`expired` → local sign-out + notice on the login page; check failure → "could not verify" screen (never access).
- UI: `src/admin/layout/AdminLayout.tsx` (sidebar/drawer, header), `pages/{LoginPage,DashboardPage,ComingSoonPage,AdminNotFoundPage}.tsx`, `admin.css`, `i18n/{en,fr,ar}.ts` + `useAdminT()`. Language: `AdminLangProvider` (stored `atria.admin.lang`).
- Supabase client: `detectSessionInUrl:false`. Session tokens are kept by supabase-js in `localStorage` (key `sb-<ref>-auth-token`).
- Tests: `tests/phase6/` (README explains what is mocked vs real) and `supabase/tests/api/admin_auth.test.ts`.

## Phase 6 — Commands Executed and Actual Results (2026-12-22)
- Baseline before changes: typecheck, lint, build passed (main JS 328.80 kB, main CSS 19.25 kB).
- After: typecheck, lint, build → passed. Main JS 328.88 kB, main CSS 19.25 kB (unchanged); `AdminApp` chunk 20.30 kB JS (6.97 kB gzip) + 5.68 kB CSS; shared `client` chunk 220.24 kB (the Supabase client, previously inside `data`).
- **MOCKED** `tests/phase6/unit.mjs` → 56/56 (fake clients; outcome mapping, `safeAdminPath`).
- **MOCKED** `tests/phase6/run.mjs` (Chromium 158 from `@sparticuz/chromium`, production builds, mocked Supabase Auth) → **353/353**: unauthenticated guard on 7 URLs; empty/invalid-format/wrong-password/unknown-email/429/500/network login; success request shape (anon key only, `is_admin` called with the user token); persistence + restore on reload + second tab; near-expired token refresh; revoked session at start and mid-session; admin right removed mid-session; non-admin (fresh login and stored session); forged and tampered stored sessions; corrupted storage; verify failures (rpc/getUser 500 + network) with Retry; logout (global revoke, offline logout, other tab, Back button); unconfigured build; public site unaffected and never loading the admin chunk; ar/fr/en direction/copy/language purity; RTL/LTR sidebar placement; 375/768/1280 no overflow; drawer behaviour; axe 0 violations on all screens; no digits/stat elements in the dashboard; whole-run request audit (no sign-up/OTP/service-key/table access).
- **Mutation check** (5 injected bugs, each caught): guard open when signed out; `is_admin` result ignored; logout not signing out; verification not bound to token; local session trusted without `getUser`.
- **REAL local PostgreSQL 16.16 + PostgREST 12.2.3 + Phase 2 migrations + Supabase STUB (not a real Supabase project)**: `supabase/tests/run_local.sh` → 81/81; `supabase/tests/api/run_api.sh` → 30/30 and `admin_auth.test.ts` 20/20 (real `is_admin()` for admin/non-admin/anon; RLS on `admin_users`/`projects`/`inquiries`; no self-promotion; PostgREST rejects expired, wrong-secret, `alg=none` and forged `service_role` JWTs; the Auth `/user` endpoint there is a local stand-in).
- Regression on the new build: Phase 4 `run.mjs` 410/410 · Phase 5 `unit.mjs` 61/61 · `run.mjs` 461/461 (one assertion updated for the new chunk layout).
- Screenshots of ar/en login, dashboard (1280/768) and the 375 drawer were generated for the review loop.

## Phase 6 — NOT Verified (be honest)
- **Real Supabase project**: no sign-in, refresh, logout or `is_admin()` call was ever made against a real project. The mock's GoTrue/PostgREST responses are written from documentation (`invalid_credentials` 400, `over_request_rate_limit` 429, `bad_jwt` 401, `session_not_found` 403, `PGRST301` 401), not captured from a real server; real CORS, real token lifetimes and the real `signOut` behaviour were not exercised.
- supabase-js behaviours the UI depends on (refresh failure removing the session, global sign-out revoking refresh tokens, cross-tab storage events) were exercised only against the mock and the installed library version.
- Only Chromium was used (Chromium 158 build from an npm package); no Firefox/Safari, real phones, screen readers or Lighthouse. Arabic/French admin wording is assistant-written (native review advised).
- Local DB tests used the Supabase STUB (roles/`auth.uid()`/`auth.jwt()`), not a real `auth` schema.
- Not tested: MFA, password change/reset, sign-in rate limits of a real project, JWT expiry settings below ~90 s (supabase-js treats such tokens as always-expiring and would refresh on every check; keep the default 1 h).
- The harness is not wired into CI or `package.json`.

## Phase 6 — Owner actions
1. Complete SUPABASE_SETUP.md §4–§5 on the real project: **disable public sign-ups**, create the single admin, insert the `admin_users` row.
2. Set `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` in Netlify (anon key only — never `service_role`). `public/_redirects` already serves the SPA for `/admin/*`.
3. Run the real check in SUPABASE_SETUP.md §6b (admin signs in and lands on the dashboard; a second, non-admin user is refused; wrong password refused; logout works) and record the result here.
4. Recommended: enable MFA for the admin account in Supabase; review the ar/fr admin copy.

## Phase 5 — What Exists
- Files: `src/public/contact.ts` (pure: validation, honeypot test, service options, WhatsApp/email parsing), `src/public/components/{ContactForm,ContactChannels}.tsx`, `src/public/pages/ContactPage.tsx`, `src/public/hooks/useInquirySubmit.ts`, `sendInquiry` in `src/public/data.ts` (lazy), `ServiceView.slug` in `services.ts`, `ServiceItem.tsx` (links with `?service=`), `Footer.tsx` (channels), `PortfolioPage.tsx` (CtaBand), icons, `--color-error`, CSS "Phase 5", locales (`contact.*`, `seo.contact`, `common.opensInNewTab`), `tests/phase5/*`.
- Form: name, email (required), phone (optional), service (optional, value = `services.slug` → `inquiries.service_key`), message. **No subject field**: `inquiries` has no such column and schema changes were out of scope. Limits mirror the DB CHECKs (name ≤200, email ≤254 + same regex, phone 5–30 of `0-9+()./- space`, message ≤5000).
- Submit path: `useInquirySubmit` → `import('../data')` → `sendInquiry` → existing `submitInquiry` (insert only; no `.select()`; anon key only). Outcomes: `unavailable` (not configured / privileged key), `rateLimited` (P0001), `invalid` (23514), `network` (ApiError without code, or lazy chunk failed), `server`. Verified in the browser: request carries no `Prefer: return=representation` and no `select=` param.
- Anti-spam: honeypot `website` only. Filled → validation still runs first, then fake success and NO request. No client-side rate limit (cannot block other visitors). Known limit: a bot posting directly to the REST API ignores the honeypot; the DB global flood guard (30/min) is unchanged and can still be exhausted by an attacker (Risk 13). A captcha/edge function would be the next step if spam appears.
- Duplicate prevention: ref lock + disabled button; success stays locked until "send another".
- Channels: from public settings `contact_whatsapp` / `contact_email` (JSON strings; format in SUPABASE_SETUP.md). Shown on Contact + footer only when valid. Footer now calls `useSettings()` on every page (one cached `site_settings` request when Supabase is configured; no request/chunk when it is not). Unconfigured build: Contact shows a translated "form not available" notice instead of a form.
- Service pathway: `/:lang/contact?service=<slug>`; unknown → ignored; visitor choice wins; query survives language switch. Only the Services page cards link with a service (Home tiles/Solutions chips were left plain to avoid more CTAs).
- CTAs reviewed: Home, Services, Solutions, About, Project details already had one closing `CtaBand`; Portfolio had none → added. Contact page has none (it is the destination). No other buttons added.
- Bundle: main JS 328.80 kB / 102.64 kB gzip (+15.25 kB: form, translations); `data` chunk 222.63 kB (Supabase still lazy; verified no client code in the main bundle).

## Phase 5 — Commands Executed and Actual Results (2026-12-21)
- Baseline before changes: typecheck, lint, build passed (main JS 313.55 kB).
- After: `npm run typecheck` → passed · `npm run lint` → passed · `npm run build` → passed (no warnings).
- `tests/phase5/unit.mjs` → **61/61** (validation limits and formats, honeypot, WhatsApp/email parsing incl. injection and local-number rejection, service options/param).
- `tests/phase5/run.mjs` (real Chromium 1243 via Playwright, production builds, MOCKED Supabase) → **461/461**: ar/fr/en × structure/labels/a11y wiring, RTL/LTR, validation + focus, success request shape, reset, double-submit bursts (same-tick and double Enter → exactly 1 request), honeypot, error mapping (invalid/rate-limited/server/aborted network; retry recovers), service pathway (click-through, bad params, language switch, DB-published service), CTA visibility matrix (both/none/only one/invalid/wrong types/settings request failing), unconfigured build, header/footer/CtaBand links, 375/768/1280 layout without overflow and with correct column order per direction, control size ≥44px/≥16px, reduced motion, axe (all rules incl. colour contrast) 0 violations on empty/error/success/network-error states, language purity, no console errors, only expected requests.
- Existing `tests/phase4/run.mjs` re-run on the new build → **410/410** (Phase 4 intact).
- Mutation check: 7 injected bugs (honeypot ignored, no in-flight guard, `?service=` ignored, local WhatsApp number accepted, `.select()` added to the insert, placeholder CTAs when empty, rate-limit mapping removed) → each made the suite fail (2, 2, 18, 4+1, 2, 28+10, 2 failing checks); source restored afterwards.
- Screenshots of ar/fr/en (1280, 375, error/success/channels states) were generated and ar 1280 + en 375 inspected: one defect found and fixed (channel values aligned to the wrong side in RTL).

## Phase 5 — NOT Verified (be honest)
- **Real Supabase**: no inquiry was ever stored in a real project. The mock returns PostgREST-shaped errors written from documentation (P0001 → HTTP 400, 23514 → 400, 500, aborted fetch); real error bodies/CORS were not seen. In particular, the classification "network = ApiError with empty code" was confirmed only against an aborted request in Chromium with the installed supabase-js. Owner check: SUPABASE_SETUP.md "Contact settings and inquiry check".
- Phase 2 SQL/API suites (81 + 30) were NOT re-run (no PostgreSQL/PostgREST here); Phase 5 changed no SQL. `supabase/tests/api` was not extended.
- Real devices, Safari/Firefox, screen readers, keyboard-only sessions beyond Tab-order/Enter checks, Lighthouse. Phase 1/3 jsdom scripts (scratch, never committed) were not re-run; only Phase 4's committed suite was.
- Arabic/French wording of the new strings is assistant-written (owner/native review advised). The success text promises no response time.
- The test harness is not wired into CI or `package.json`.
- Honeypot field name `website` might be auto-filled by an unusual password manager/extension (a real visitor would then see success but send nothing). Not observed; rename in `ContactForm.tsx` if reports appear.

## Phase 5 — Owner actions
1. Set `contact_whatsapp` and `contact_email` in `site_settings` (SUPABASE_SETUP.md) or leave empty to keep the CTAs hidden.
2. Run the real end-to-end check (send one inquiry; confirm the row; confirm anon cannot read `inquiries`) and record the result here.
3. Confirm the production Netlify env has `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`; otherwise the Contact page shows "not available".
4. Review ar/fr copy under `contact.*`.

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
- (Phase 6) Security decisions: authorization = Auth-server-verified session + `is_admin()` RPC (literal `true` only); the UI guard is advisory, RLS is the boundary; failures to verify never grant access; admin and non-admin errors on sign-in look the same where they could leak account existence; logout revokes all sessions; no service-role key, no registration, no new migration. Session tokens sit in `localStorage` (supabase-js default): acceptable for one admin while the site has no user-supplied HTML, but Phase 9 should add a CSP and `X-Robots-Tag: noindex` for `/admin/*` (only a `<meta>` noindex exists now).
- (Phase 6) Admin routes `/admin/portfolio` and `/admin/content` are placeholders only. Future admin routes whose last segment equals a public route (e.g. `portfolio/:slug`) are safe because `/admin…` is matched first in `AppRoutes.tsx` — keep it that way.
- (Phase 6) No roadmap phase covers reading `inquiries` in the admin (policies exist since Phase 2); decide where it belongs before Phase 7/8.
- Hand-maintained DB types (keep in sync with migrations).
- `public_projects`/`public_project_images` are intentional definer views (Security Advisor warns).
- Public-bucket copies stay URL-reachable until cleanup; Phase 7 MUST delete copies and null `public_path` on unpublish/delete.
- Global flood guard: 30 inquiries/minute total (can be abused to block the form); add honeypot/captcha in Phase 5.
- `inquiries` insert must not use `.select()`/RETURNING (visitors cannot read rows).
- Seeded service titles in ar/fr are the same proposals used in the UI (owner review).
- Tagline translations and logo remain open from Phase 1.

## Hard Constraints (unchanged)
Arabic default; real portfolio content only; never invent contact data/clients/projects; no service-role key in frontend/repo; RLS on all tables; minimal dependencies; free-tier compatible; never claim a test passed unless executed; do only your phase; update HANDOFF.md + CHANGELOG.md.

## EXACT NEXT STEP (after Phase 6)
Owner: do the Phase 6 owner actions above (real-project sign-in check), then the pending Phase 4 / Phase 5 real-project checks. Then start **Phase 7 — Admin: Portfolio CMS** (needs P2 + P6): replace `ComingSoonPage section="portfolio"`, reuse `AdminLayout`/`useAdminAuth`/`useAdminT`, add new admin strings to `src/admin/i18n/*`, never weaken RLS, and delete public-bucket copies on unpublish/delete.

## (Previous) NEXT STEP (after Phase 5)
Owner: complete the Phase 5 owner actions above, then verify Phase 4 on the real Supabase project (checklist under "Phase 4 — NOT Verified"), then review ar/fr wording of the new labels. Then start **Phase 6 — Admin Auth & Shell** (needs P2 only; do not start unless assigned). Everything below is the pre-Phase-4 step list, kept for the owner items still open.

## (Previous) STEP
1. Owner: (a) complete SUPABASE_SETUP.md on a real project and record the real results here; (b) review/replace the DRAFT ar/fr/en copy from Phase 3 (search `data-placeholder` / the `*.details` and `about` keys) and supply the studio story (About) — either in `src/i18n/locales/*.ts` or later via the `about_text` setting / `services` rows; (c) open the four pages in a real browser at three widths and report visual issues.
2. Then start **Phase 4 — Portfolio (public)** per ROADMAP.md (needs P2 + P3, both done): list, category filter, details page, gallery, lazy images, empty state, unknown slug → 404. Reuse `useRemoteData`/`ErrorNotice`/`LoadingBlock`; keep the Supabase client behind the lazy `data` chunk. Add the Home "featured published projects" block in that phase (intentionally omitted in Phase 3). Do not begin Phase 5+ unless assigned.

## Phase 7.1: visual redesign, first pass (pending owner approval)

- New layer `src/styles/studio.css`; home page recomposed (brand-board hero, service index, stepped Design/Build/Elevate, sector list).
- Other public pages, header and footer restyled through CSS only. Colors, fonts and logo unchanged.
- Open: no visual/browser check at 375/768/1280/1440 or RTL; bespoke layouts for Solutions, About, Portfolio and Contact; admin restyle.
- Pre-existing: delete `src/admin/AdminReserved.tsx` (listed in DELETED_FILES.txt); it breaks typecheck.

2026-12-23: Homepage rebuilt, build passes, still pending owner approval.
