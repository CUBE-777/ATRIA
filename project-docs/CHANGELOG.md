# ATRIA — CHANGELOG

Format: [Keep a Changelog](https://keepachangelog.com) style. Newest first. Each entry: date, phase, type (Added/Changed/Fixed/Removed/Security), files, and verification actually performed.

## [Unreleased]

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
