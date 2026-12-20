# ATRIA — HANDOFF (self-contained)

## Project in One Paragraph
ATRIA Digital & Creative Studio: premium multilingual (ar default RTL, fr, en) studio website. React + Vite + TypeScript, Supabase (DB/Auth/Storage, RLS) as CMS for ONE admin, Netlify hosting. Built in independent phases by different Claude accounts. Read project-docs/PROJECT.md, BRAND.md, ARCHITECTURE.md, ROADMAP.md first. Repo: CUBE-777/ATRIA.

## Current Status
- Phase 0: COMPLETE. Phase 1 (Foundation): COMPLETE (2026-12-20).
- Next: Phase 2 — Supabase Schema & Security. Not started.

## Completed Work (Phase 1)
App scaffold; routing (`/` → `/ar`, `/:lang/*`, invalid lang → `/ar`, reserved `/admin/*` with no auth); typed in-house i18n; RTL/LTR via `<html dir>` + CSS logical properties; design tokens/base/components CSS; Button/ButtonLink/Container/PageHeader/PlaceholderNotice/Logo; header, footer, language switcher, responsive mobile nav; placeholder pages for all public routes (no invented content); `.env.example`; `public/_redirects`.

## Important Files
- `src/app/AppRoutes.tsx`, `LangLayout.tsx`, `RootRedirect.tsx` — routing.
- `src/i18n/` — `config.ts` (languages, default, storage), `paths.ts`, `locales/{ar,fr,en}.ts` (en defines the type; ar/fr must match), `I18nProvider.tsx`, `I18nContext.ts` (`useI18n()` → `{lang, dir, t}`).
- `src/public/layout/` — Header, Footer, LanguageSwitcher, PublicLayout. `src/public/pages/` — pages. `src/public/content.ts` — service/sector keys.
- `src/shared/ui/`, `src/shared/hooks/usePageTitle.ts`; `src/styles/{tokens,base,components}.css`.
- Add new user-facing text ONLY in all three locale files. Use CSS logical properties only. Add new derived colors to BRAND.md first.

## Dependencies Added
Runtime: react, react-dom, react-router-dom, @fontsource/montserrat, @fontsource/ibm-plex-sans-arabic. Dev: vite, @vitejs/plugin-react, typescript, eslint, @eslint/js, typescript-eslint, eslint-plugin-react-hooks, eslint-plugin-react-refresh, globals, @types/react, @types/react-dom, @types/node. (No i18n or UI libraries.)

## Commands Executed and Actual Results
- `npm install` → 0 vulnerabilities reported.
- `npm run typecheck` (`tsc -b`) → passed (after fixing one TS error found on first run).
- `npm run lint` → passed, no warnings.
- `npm run build` → passed (65 modules; JS 274 kB / 87 kB gzip; CSS 9.7 kB).
- Runtime script (jsdom + tsx, installed with `--no-save`, NOT committed): 108/108 checks passed — `/`→`/ar`; dir/lang per language; all routes × 3 languages render the right h1 and stay on route; no mixed-language text in `main`; 404 per language; invalid lang → `/ar`; language switch keeps route (incl. project slug); explicit choice persisted; mobile nav open/close/Escape/link/language switch; `/admin` reserved + noindex; no console errors/warnings.
- Static greps: no physical-direction CSS properties; no hardcoded UI strings outside locales; no secrets.
- NOT executed: real-browser/visual testing (no browser available), Lighthouse/axe, device testing. Layout, fonts rendering, and the mobile breakpoint look were not visually verified.

## Known Issues / Notes
- `/` honours a language stored by an explicit switcher click (per ARCHITECTURE); clean first visit → `/ar`.
- Tagline ar/fr translations are proposals (owner review). Logo is a temporary text wordmark.
- Footer uses `new Date().getFullYear()`; no contact details exist (none invented).
- Language links in the switcher always show native names (العربية / Français / English).
- Not pushed to GitHub from this environment unless stated by the user; deliver as committed files/zip.

## Pending Work
Phases 2–10 per ROADMAP.md.

## Hard Constraints (unchanged)
Arabic default; real portfolio content only; never invent contact data; no service-role key in frontend/repo; RLS on all tables; minimal dependencies; free-tier compatible; never claim a test passed unless executed; do only your phase; update HANDOFF.md + CHANGELOG.md.

## Decisions Recorded
Arabic font = IBM Plex Sans Arabic. Contact messages → Supabase `inquiries` (anon insert-only). Client names private by default (`client_publishable=false`); public data must not leak them. Public/private asset buckets are separate. Prerendering deferred to Phase 9.

## EXACT NEXT STEP
Start **Phase 2 — Supabase Schema & Security** (ROADMAP.md): SQL migrations (tables incl. `inquiries`), RLS + `is_admin()`, public view hiding private client info, two storage buckets + policies, TS types + typed API layer, owner setup guide; test RLS as anon vs admin and record actual results. Do not begin Phase 3.
