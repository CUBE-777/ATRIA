# ATRIA — CHANGELOG

Format: [Keep a Changelog](https://keepachangelog.com) style. Newest first. Each entry: date, phase, type (Added/Changed/Fixed/Removed/Security), files, and verification actually performed.

## [Unreleased]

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
