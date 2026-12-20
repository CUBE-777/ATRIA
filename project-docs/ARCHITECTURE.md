# ATRIA — ARCHITECTURE (PLAN ONLY, NOT IMPLEMENTED)

## 1. Stack
React + Vite + TypeScript · React Router · Supabase (Postgres, Auth, Storage) · Netlify. Dependencies kept minimal; every addition justified in CHANGELOG.

Dependencies (Phase 1 actual): `react`, `react-dom`, `react-router-dom`, `@fontsource/montserrat`, `@fontsource/ibm-plex-sans-arabic`. i18n is **in-house** (no i18n library); styling is plain CSS with design tokens (no UI kit). Later candidates: `@supabase/supabase-js` (P2), `zod` (P5), optional image-compression lib (P7); metadata approach decided in P9.

## 2. Structure (proposed)
```
src/
  app/            router, providers, layouts
  public/         pages + components of the public site
  admin/          admin pages + components (lazy-loaded chunk)
  shared/         ui primitives, hooks, utils, types
  i18n/           config.ts, paths.ts, translations.ts, I18nContext.ts, I18nProvider.tsx, locales/{ar,fr,en}.ts (typed TS modules; fr/ar must match the `en` shape at compile time)
  lib/            supabase client, API functions
  styles/         tokens.css, global.css, rtl helpers
public/           static assets, _redirects
```
Public and admin are separate route trees; admin code is code-split so visitors never download it.

## 3. Routing & i18n
- `/` → redirect to `/ar` (Arabic default). A language stored in localStorage (`atria.lang`) is written ONLY when the user clicks the language switcher; `/` redirects to it if present, otherwise `/ar`. Browser language is never used. Invalid `:lang` → `/ar`. `/admin/*` is reserved (no auth until Phase 6).
- Routes: `/:lang/`, `/:lang/services`, `/:lang/solutions`, `/:lang/portfolio`, `/:lang/portfolio/:slug`, `/:lang/about`, `/:lang/contact`; admin: `/admin/*` (no lang prefix; language from admin preference).
- `<html lang dir>` set on language change. Invalid lang → redirect `/ar`.
- UI strings: JSON locale files. Dynamic content: stored per language in DB (see §4).
- SEO: per-language title/description, `hreflang` alternates + `x-default` (ar), canonical URLs, sitemap per language.
- SPA SEO risk: client-rendered metadata may be weakly indexed. Options (decide in Phase 9): Netlify prerendering / build-time static prerender of public routes. See ROADMAP risks.

## 4. Database Plan (Supabase Postgres; migrations are NOT created in Phase 0)
Multilingual fields use `jsonb` shaped `{"ar": "...", "fr": "...", "en": "..."}` (simple, fewer joins). Validation via CHECK/zod.

| Table | Key columns |
|---|---|
| `admin_users` | `user_id uuid PK → auth.users` (single row; allowlist for authorization) |
| `site_settings` | `key text PK`, `value jsonb` (whatsapp number, email, social links, hero/about text, SEO defaults) |
| `services` | `id`, `slug`, `sort_order`, `title jsonb`, `summary jsonb`, `description jsonb`, `icon`, `is_published` |
| `categories` | `id`, `slug`, `name jsonb`, `sort_order` |
| `projects` | `id`, `slug`, `category_id`, `title jsonb`, `client_name text null`, `client_publishable bool NOT NULL DEFAULT false`, `description jsonb`, `challenge jsonb`, `solution jsonb`, `deliverables jsonb` (per-lang arrays), `technologies text[]`, `project_url text null`, `cover_image_id`, `status` (`draft`/`published`), `published_at`, `sort_order`, timestamps |
| `project_images` | `id`, `project_id`, `storage_path`, `alt jsonb`, `sort_order`, `width`, `height` |
| `inquiries` (DECIDED: contact messages stored in Supabase) | `id`, `name`, `email/phone`, `service`, `message`, `lang`, `created_at` |

## 5. Row Level Security (RLS enabled on ALL tables)
Helper: `is_admin()` = `exists(select 1 from admin_users where user_id = auth.uid())` (SECURITY DEFINER, fixed search_path).
- Public (anon): `SELECT` only on `projects` where `status='published'`, `project_images` of published projects, `categories`, `services` where published, `site_settings` (public keys only — never store secrets there).
- Admin: full CRUD on all content tables via `is_admin()`.
- `inquiries`: anon `INSERT` only — anonymous visitors must NEVER read, update, or delete inquiries; admin `SELECT/UPDATE/DELETE`. Column constraints (length limits) + spam protection (honeypot/rate limiting) in P5.
- `admin_users`: no public access; admin read-only; insert via SQL editor only.
- Draft data never exposed. **Client names are private by default** (`client_publishable = false`). Public project data must not expose private client information: anon reads go through a public view/column-limited access that returns `client_name` only when `client_publishable = true` (exact mechanism in Phase 2; anon must have no direct SELECT on `client_name`).

## 6. Storage (updated in Phase 1 — separate access rules)
Two buckets with separate policies (final names/mechanism implemented in Phase 2):
- `project-media-public` — ONLY assets of published projects. Public read; write/delete admin only. An asset is placed here when its project is published (copy/move) and removed on unpublish/delete.
- `project-media-private` — drafts and unpublished/sensitive assets. NO public access; admin-only read/write (admin previews via signed URLs).
- Public images must never expose private drafts or sensitive assets. Do NOT rely on "unguessable paths" for privacy.
- Limits: allowed MIME (jpeg, png, webp), max ~5 MB pre-compression; client-side resize to ≤2000px and WebP conversion before upload.
- Free tier awareness: Supabase ~1 GB storage, ~500 MB DB, limited egress; Netlify free bandwidth/build minutes. Use Supabase image transformations only if plan allows. Free projects may pause after inactivity.

## 7. Authentication & Authorization
- Supabase Auth email+password for ONE admin; public sign-ups disabled in dashboard; admin created manually and inserted in `admin_users`.
- Frontend uses only the **anon key**. Service-role key NEVER in frontend, repo, or Netlify client env (`VITE_*`).
- Protected routes: guard checks session AND `admin_users` membership; real enforcement is RLS, not UI.
- Consider MFA and strong password; session refresh handled by supabase-js.

## 8. Data Flow
Public: React page → `lib/api` (anon client) → Supabase REST (RLS-filtered) → typed result → localized by `lang` → render with loading/empty/error states.
Admin: login → session → admin routes → CRUD via same client with admin JWT → RLS authorizes → uploads to Storage → paths stored in `project_images`.
Contact: form → validation (zod) + honeypot → anon insert into `inquiries` (Phase 5); WhatsApp/email via configured links.

## 9. Security Checklist
RLS on every table · no service-role in client · env vars via Netlify UI (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) · input validation client + DB constraints · sanitize any rich text (prefer plain text/markdown, no raw HTML injection) · security headers via `netlify.toml` (CSP, X-Content-Type-Options, Referrer-Policy) · admin `noindex` · rate-limit/honeypot for contact form · image MIME/size checks.

## 10. Performance
Route-level code splitting, lazy images with width/height, WebP, font subsetting/self-hosting, minimal JS, cached Supabase queries, no layout shift, Lighthouse targets: Perf ≥90, A11y ≥95, SEO ≥95 (verify in Phase 9, report only measured values).

## 11. Deployment
Netlify: build `vite build`, publish `dist`, SPA fallback `/* /index.html 200`, env vars in dashboard, deploy previews. Settings untouched in Phase 0.

## 12. Phase 1 Implementation Notes
- Routing: `src/app/AppRoutes.tsx` — `/` (RootRedirect), `/admin/*` (reserved), `/:lang` (LangLayout validates language, provides `I18nProvider`, renders `PublicLayout`) with children: index, services, solutions, portfolio, portfolio/:slug, about, contact, `*` (in-language 404).
- `I18nProvider` sets `<html lang dir>` in a layout effect; `index.html` ships `lang="ar" dir="rtl"` to avoid a flash.
- Language switcher swaps the first path segment (`switchLangPath`), preserving the rest, search and hash.
- Layout: `src/public/layout/{Header,Footer,LanguageSwitcher,PublicLayout}.tsx`; mobile nav is a toggle button + panel (breakpoint 64em).
- Design system: `src/styles/{tokens,base,components}.css`; UI primitives in `src/shared/ui/` (Button, ButtonLink, Container, PageHeader, PlaceholderNotice, Logo, icons).
- No Supabase client, env access, auth, or migrations exist yet.
