# ATRIA — HANDOFF (self-contained)

## Project in One Paragraph
ATRIA Digital & Creative Studio: premium multilingual (ar default RTL, fr, en) studio website. React + Vite + TypeScript, Supabase (DB/Auth/Storage, RLS) as CMS for ONE admin, Netlify hosting. Built in independent phases by different Claude Free accounts. Read PROJECT.md, BRAND.md, ARCHITECTURE.md, ROADMAP.md in project-docs/ first.

## Current Status
- Phase 0 (documentation): COMPLETE, pending owner review.
- Application code: none. Dependencies: none installed. Migrations: none. Deployment settings: untouched.
- Last updated: 2026-12-20 (Phase 0).

## Completed Work
Created project-docs/: PROJECT.md, BRAND.md, ARCHITECTURE.md, ROADMAP.md, HANDOFF.md, CHANGELOG.md.

## Pending Work
Phases 1–10 per ROADMAP.md.

## Hard Constraints
- Arabic is the default; RTL for ar, LTR for fr/en; use CSS logical properties.
- Real portfolio content only; never fabricate clients/testimonials/stats; never invent phone/email/address.
- Supabase service-role key never in frontend/repo. RLS on all tables.
- Minimal dependencies; free-tier compatible.
- Palette: #0B0F14, #2563EB, #94A3B8, #FFFFFF. Font: Montserrat (+ Arabic pairing).
- Out of scope v1: payments, client accounts, booking, CRM, marketing automation, analytics dashboards.
- Never claim a test/build passed unless executed. Do only your phase. Update HANDOFF.md + CHANGELOG.md at the end.

## Open Decisions (see ROADMAP "Risks")
Arabic font; prerendering approach; contact-form storage; client_name exposure method; public bucket acceptability.

## EXACT NEXT STEP
Owner reviews/approves project-docs/ (resolve or accept open decisions). Then start **Phase 1 — Foundation** as defined in ROADMAP.md: inspect project-docs/, scaffold Vite+React+TS, set up routing `/:lang`, i18n, RTL/LTR, tokens, layout shell. Do not begin Phase 2.

## Phase Log Template (append per phase)
```
### Phase N — Name — YYYY-MM-DD
Done: ...
Files changed: ...
Tests/builds actually run: command → result
Known issues: ...
Next step: ...
```
