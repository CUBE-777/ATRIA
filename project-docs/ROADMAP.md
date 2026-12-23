# ATRIA — ROADMAP

Rules for EVERY phase: (1) inspect current project + HANDOFF.md, (2) understand existing architecture, (3) implement ONLY assigned scope, (4) run relevant tests/builds, (5) document changes in CHANGELOG.md, (6) update HANDOFF.md. Never claim a test passed unless executed. Do not start the next phase.

## Dependency Graph
P0 → P1 → P2 → (P3, P5 after P1; P4 needs P2+P3) → P6 needs P2 → P7 needs P6+P4 → P8 needs P7 → P9 needs all → P10.

## Phase 0 — Documentation (this phase)
Scope: project-docs/ only. Done when six docs exist, consistent, reviewed by owner. No code/deps/migrations.

## Phase 1 — Foundation — STATUS: COMPLETE (2026-12-20)
Implements the foundation ONLY. Supabase database/storage/RLS = Phase 2. Contact form = Phase 5. Prerendering/SEO rendering strategy stays deferred to Phase 9. See HANDOFF.md for actual results.
Depends: P0. Scope: Vite+React+TS scaffold, lint/format, routing with `/:lang`, i18n infrastructure (ar default), RTL/LTR switching, design tokens (colors, fonts incl. Arabic font choice, spacing), layout shell (header, nav, footer, language switcher), base UI primitives, placeholder pages, Netlify SPA config files (`_redirects`), `.env.example`.
Acceptance: `npm run build` + lint + typecheck pass (executed); `/` → `/ar` RTL; fr/en LTR; switcher preserves route; reduced-motion respected; no hardcoded user-facing strings.

## Phase 2 — Supabase Schema & Security — STATUS: COMPLETE (2026-12-20); verified locally, NOT yet against a real Supabase project
Depends: P1. Scope: SQL migrations (tables, constraints, indexes incl. `inquiries` + `client_publishable DEFAULT false`), RLS policies (anon insert-only on `inquiries`), public view hiding private client info, `is_admin()`, TWO storage buckets (public = published assets only; private = drafts/unpublished) + policies, seed for categories/services structure (no fake projects/clients), TS types, typed API layer, `docs` for owner setup steps.
Actual: 7 migrations, 81 SQL RLS checks + 30 API checks passed on a local PostgreSQL 16 with a Supabase stub (see HANDOFF). Owner must still run SUPABASE_SETUP.md §3–§6 on the real project.
Acceptance: RLS verified with anon vs admin test queries (documented, executed); draft projects invisible to anon; anon cannot write; no service key in repo.

## Phase 3 — Public Pages (static/service content) — STATUS: COMPLETE (2026-12-21); copy is DRAFT pending owner review; not checked in a real browser (see HANDOFF)
Depends: P1 (P2 for services/settings data). Scope: Home, Services, Solutions, About pages, full ar/fr/en copy (owner-provided or clearly marked placeholder needing review), SEO metadata per language, loading/empty/error states.
Acceptance: all pages in 3 languages, correct direction, no mixed language, a11y checks (executed) with no critical issues.

## Phase 4 — Portfolio (public) — STATUS: IMPLEMENTED & tested in a real browser against a MOCKED Supabase (2026-12-21); NOT verified against a real Supabase project, so the acceptance criterion "only published shown" is owner-pending (see HANDOFF)
Depends: P2, P3. Scope: list, category filter, details page, image gallery, lazy loading, empty state when no projects.
Acceptance: only published shown; unknown slug → 404 page; filter works in all languages; no fabricated content.

## Phase 5 — Contact & Conversion — STATUS: IMPLEMENTED & tested in a real browser against a MOCKED Supabase (2026-12-21); NOT verified against a real Supabase project, so "submission tested end-to-end" is owner-pending (see HANDOFF)
Depends: P1 (P2 for settings). Scope: contact form (validation, honeypot, states) storing to Supabase `inquiries` (decided), WhatsApp + email CTAs from settings, service inquiry pathway (service preselect), CTAs site-wide.
Acceptance: submission tested end-to-end; hidden CTAs when settings empty; no invented contact data.

## Phase 6 — Admin Auth & Shell — STATUS: IMPLEMENTED (2026-12-22); tested in a real browser against a MOCKED Supabase Auth and against real local PostgreSQL/PostgREST; NOT verified against a real Supabase project (owner-pending, see HANDOFF)
Depends: P2. Scope: login, session handling, protected routes, admin layout (3 languages), logout, noindex.
Acceptance: unauthenticated access redirected (DONE, tested); non-admin authenticated user denied (DONE: UI denies on `is_admin()`=false; data denied by RLS, tested on real local PostgreSQL); sign-ups disabled documented (DONE, SUPABASE_SETUP §4 — the owner must still switch it off in their project).
Delivered: email/password login at `/admin/login`, session persistence/restore/refresh, secure logout (global revoke), guard on every `/admin/*` route, responsive shell (sidebar/drawer, header with admin email + logout, dashboard home with NO data, placeholder pages for Portfolio (Phase 7) and Site content (Phase 8)), ar/fr/en with RTL/LTR. Not delivered on purpose: registration, password reset, MFA UI, role management, any CMS.

## Phase 7 — Brand Identity & Design System — STATUS: IMPLEMENTED (draft logo and dark theme pending owner approval)
Portfolio CMS below is deferred until this is done; renumbering is an owner decision.

## Phase 7 (deferred) — Admin: Portfolio CMS
Depends: P6, P4. Scope: project CRUD, publish/unpublish, multilingual forms, category management, image upload (validation, compression, reorder, cover), delete with storage cleanup, confirmation dialogs.
Acceptance: full lifecycle verified; draft→publish reflected publicly; storage permissions verified; publish copies images to the public bucket and sets `public_path`; unpublish/delete REMOVES public copies and nulls `public_path` (see SUPABASE_SETUP.md §7).

## Phase 8 — Admin: Site Content
Depends: P7. Scope: edit services, site settings (contact info, hero/about text, SEO defaults).
Acceptance: changes appear on public site without code change/rebuild.

## Phase 9 — SEO, Performance, Accessibility
Depends: P1–P8. Scope: hreflang/sitemap/robots, prerender decision implementation, image optimization audit, Lighthouse/axe runs, contrast fixes, security headers.
Acceptance: measured scores reported honestly; keyboard navigation verified.

## Phase 10 — QA & Launch
Depends: P9. Scope: cross-browser/device QA, RTL review, Netlify deploy + env, domain setup docs, owner handover guide.
Acceptance: production build deployed, smoke test checklist executed and recorded.

## Risks / Unresolved Decisions
1. ~~Arabic font choice~~ — RESOLVED: IBM Plex Sans Arabic.
2. SPA SEO vs prerendering (Phase 9).
3. ~~Contact form storage~~ — RESOLVED: Supabase `inquiries` (anon insert-only). Open: spam protection approach (P5).
4. ~~Public bucket~~ — RESOLVED: separate public (published only) and private (drafts) buckets; mechanism in P2.
5. Supabase free-tier project pausing, storage/egress limits. Phase 2 RLS/migrations are untested on a real project (owner to run SUPABASE_SETUP.md §6).
6. ~~`client_name`~~ — RESOLVED in P2: private by default, exposed only via `public_projects` when `client_publishable`.
7. Logo asset not yet designed; real portfolio content, About copy, and contact details must come from the owner (none invented).
8. Gray #94A3B8 fails contrast on white for text (see BRAND.md).
9. Multi-account handoff: context loss → HANDOFF.md must stay accurate.
10. Tagline translations (ar/fr) are proposals — owner review. 11. Phase 1 visuals were not checked in a real browser (see HANDOFF).
12. Public-bucket copies stay URL-reachable until Phase 7 cleanup on unpublish. 13. Global inquiry flood guard (30/min) can be abused to block the form. Phase 5 added a honeypot only (no client-side blocking, no new DB change): it does NOT stop a bot that posts straight to the REST API, so the flood-guard trade-off remains; a captcha/Edge Function stays a possible later hardening. 14. Supabase Security Advisor will flag the two intentional definer views.

## Phase 7.1: visual redesign, first pass (pending owner approval)

- New layer `src/styles/studio.css`; home page recomposed (brand-board hero, service index, stepped Design/Build/Elevate, sector list).
- Other public pages, header and footer restyled through CSS only. Colors, fonts and logo unchanged.
- Open: no visual/browser check at 375/768/1280/1440 or RTL; bespoke layouts for Solutions, About, Portfolio and Contact; admin restyle.
- Pre-existing: delete `src/admin/AdminReserved.tsx` (listed in DELETED_FILES.txt); it breaks typecheck.
