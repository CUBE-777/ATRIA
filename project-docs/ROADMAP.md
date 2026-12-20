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

## Phase 2 — Supabase Schema & Security
Depends: P1. Scope: SQL migrations (tables, constraints, indexes incl. `inquiries` + `client_publishable DEFAULT false`), RLS policies (anon insert-only on `inquiries`), public view hiding private client info, `is_admin()`, TWO storage buckets (public = published assets only; private = drafts/unpublished) + policies, seed for categories/services structure (no fake projects/clients), TS types, typed API layer, `docs` for owner setup steps.
Acceptance: RLS verified with anon vs admin test queries (documented, executed); draft projects invisible to anon; anon cannot write; no service key in repo.

## Phase 3 — Public Pages (static/service content)
Depends: P1 (P2 for services/settings data). Scope: Home, Services, Solutions, About pages, full ar/fr/en copy (owner-provided or clearly marked placeholder needing review), SEO metadata per language, loading/empty/error states.
Acceptance: all pages in 3 languages, correct direction, no mixed language, a11y checks (executed) with no critical issues.

## Phase 4 — Portfolio (public)
Depends: P2, P3. Scope: list, category filter, details page, image gallery, lazy loading, empty state when no projects.
Acceptance: only published shown; unknown slug → 404 page; filter works in all languages; no fabricated content.

## Phase 5 — Contact & Conversion
Depends: P1 (P2 for settings). Scope: contact form (validation, honeypot, states) storing to Supabase `inquiries` (decided), WhatsApp + email CTAs from settings, service inquiry pathway (service preselect), CTAs site-wide.
Acceptance: submission tested end-to-end; hidden CTAs when settings empty; no invented contact data.

## Phase 6 — Admin Auth & Shell
Depends: P2. Scope: login, session handling, protected routes, admin layout (3 languages), logout, noindex.
Acceptance: unauthenticated access redirected; non-admin authenticated user denied by RLS (tested); sign-ups disabled documented.

## Phase 7 — Admin: Portfolio CMS
Depends: P6, P4. Scope: project CRUD, publish/unpublish, multilingual forms, category management, image upload (validation, compression, reorder, cover), delete with storage cleanup, confirmation dialogs.
Acceptance: full lifecycle verified; draft→publish reflected publicly; storage permissions verified.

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
5. Supabase free-tier project pausing, storage/egress limits.
6. `client_name` private by default; exact view/column mechanism in P2.
7. Logo asset not yet designed; real portfolio content, About copy, and contact details must come from the owner (none invented).
8. Gray #94A3B8 fails contrast on white for text (see BRAND.md).
9. Multi-account handoff: context loss → HANDOFF.md must stay accurate.
10. Tagline translations (ar/fr) are proposals — owner review. 11. Phase 1 visuals were not checked in a real browser (see HANDOFF).
