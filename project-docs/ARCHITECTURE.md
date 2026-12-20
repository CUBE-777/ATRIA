# ATRIA — ARCHITECTURE (PLAN ONLY, NOT IMPLEMENTED)

## 1. Stack
React + Vite + TypeScript · React Router · Supabase (Postgres, Auth, Storage) · Netlify. Dependencies kept minimal; every addition justified in CHANGELOG.

Candidate dependencies (decide in Phase 1): `react-router-dom`, `@supabase/supabase-js`, `react-i18next` + `i18next` (or a small in-house i18n), `react-helmet-async` (or React 19 native metadata), `zod` (validation), optional `browser-image-compression`. Styling: plain CSS with design tokens/CSS modules (no heavy UI kit).

## 2. Structure (proposed)
```
src/
  app/            router, providers, layouts
  public/         pages + components of the public site
  admin/          admin pages + components (lazy-loaded chunk)
  shared/         ui primitives, hooks, utils, types
  i18n/           config, locales/{ar,fr,en}/*.json
  lib/            supabase client, API functions
  styles/         tokens.css, global.css, rtl helpers
public/           static assets, _redirects
```
Public and admin are separate route trees; admin code is code-split so visitors never download it.

## 3. Routing & i18n
- `/` → redirect to `/ar` (Arabic default). Remembered choice (localStorage) applies only to explicit user selection; first visit always `ar`. (Do NOT auto-detect browser language unless owner decides.)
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
| `projects` | `id`, `slug`, `category_id`, `title jsonb`, `client_name text null`, `client_publishable bool`, `description jsonb`, `challenge jsonb`, `solution jsonb`, `deliverables jsonb` (per-lang arrays), `technologies text[]`, `project_url text null`, `cover_image_id`, `status` (`draft`/`published`), `published_at`, `sort_order`, timestamps |
| `project_images` | `id`, `project_id`, `storage_path`, `alt jsonb`, `sort_order`, `width`, `height` |
| `inquiries` (optional, decision pending) | `id`, `name`, `email/phone`, `service`, `message`, `lang`, `created_at` |

## 5. Row Level Security (RLS enabled on ALL tables)
Helper: `is_admin()` = `exists(select 1 from admin_users where user_id = auth.uid())` (SECURITY DEFINER, fixed search_path).
- Public (anon): `SELECT` only on `projects` where `status='published'`, `project_images` of published projects, `categories`, `services` where published, `site_settings` (public keys only — never store secrets there).
- Admin: full CRUD on all content tables via `is_admin()`.
- `inquiries` (if used): anon `INSERT` only (no select/update/delete); admin `SELECT/DELETE`.
- `admin_users`: no public access; admin read-only; insert via SQL editor only.
- Draft data never exposed: `client_name` exposed only when `client_publishable`, enforced by a public view or column-limited query (decide in Phase 2).

## 6. Storage
- Bucket `project-media`: public read (files are only referenced from published projects; draft file paths are unguessable UUIDs — document that public bucket means URL-knowable), write/update/delete admin only via storage RLS using `is_admin()`.
- Limits: allowed MIME (jpeg, png, webp), max size ~5 MB pre-compression; client-side resize to ≤2000px and WebP conversion before upload.
- Free tier awareness: Supabase ~1 GB storage, ~500 MB DB, limited egress; Netlify free bandwidth/build minutes. Use Supabase image transformations only if plan allows; otherwise pre-generate sizes client-side. Projects pause after inactivity on free plan — note for ops.

## 7. Authentication & Authorization
- Supabase Auth email+password for ONE admin; public sign-ups disabled in dashboard; admin created manually and inserted in `admin_users`.
- Frontend uses only the **anon key**. Service-role key NEVER in frontend, repo, or Netlify client env (`VITE_*`).
- Protected routes: guard checks session AND `admin_users` membership; real enforcement is RLS, not UI.
- Consider MFA and strong password; session refresh handled by supabase-js.

## 8. Data Flow
Public: React page → `lib/api` (anon client) → Supabase REST (RLS-filtered) → typed result → localized by `lang` → render with loading/empty/error states.
Admin: login → session → admin routes → CRUD via same client with admin JWT → RLS authorizes → uploads to Storage → paths stored in `project_images`.
Contact: form → validation (zod) + honeypot → (decision) Netlify Forms OR `inquiries` insert; WhatsApp/email via configured links.

## 9. Security Checklist
RLS on every table · no service-role in client · env vars via Netlify UI (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) · input validation client + DB constraints · sanitize any rich text (prefer plain text/markdown, no raw HTML injection) · security headers via `netlify.toml` (CSP, X-Content-Type-Options, Referrer-Policy) · admin `noindex` · rate-limit/honeypot for contact form · image MIME/size checks.

## 10. Performance
Route-level code splitting, lazy images with width/height, WebP, font subsetting/self-hosting, minimal JS, cached Supabase queries, no layout shift, Lighthouse targets: Perf ≥90, A11y ≥95, SEO ≥95 (verify in Phase 9, report only measured values).

## 11. Deployment
Netlify: build `vite build`, publish `dist`, SPA fallback `/* /index.html 200`, env vars in dashboard, deploy previews. Settings untouched in Phase 0.
