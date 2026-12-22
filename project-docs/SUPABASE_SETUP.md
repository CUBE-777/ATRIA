# ATRIA — SUPABASE SETUP GUIDE (Phase 2)

Everything here is done by the site owner in the Supabase dashboard / CLI. **No credentials are stored in this repo.** Dashboard labels change over time; names below are approximate.

## 0. What Phase 2 provides
`supabase/migrations/` (7 ordered SQL files) · `src/lib/supabase/` (client + DB types) · `src/lib/api/` (typed public API) · `supabase/tests/` (local RLS + API tests).

## 1. Create the project (free tier)
1. Create a Supabase project (free plan). Save the database password in a password manager.
2. Free-tier awareness (verify current limits on supabase.com/pricing): small database and storage quotas, limited egress, and free projects may **pause after inactivity** — visit the dashboard to resume. Images are limited to ≤5 MB per file by bucket settings; compress before upload (Phase 7).

## 2. Frontend environment variables
In **Project Settings → API** copy only the **Project URL** and the **anon / publishable key**.
- Local: copy `.env.example` → `.env.local`, fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Netlify: Site settings → Environment variables → add the same two variables.
- **NEVER** put the `service_role` / secret key in `.env*`, source code, Netlify `VITE_*` variables, or chat. The client refuses to start if a service-role/secret key is supplied. If a secret key was ever exposed, rotate it immediately in the dashboard.

## 3. Apply the migrations (in order)
Option A — CLI: install the Supabase CLI, `supabase login`, `supabase link --project-ref <YOUR_PROJECT_REF>`, `supabase db push`.
Option B — Dashboard: **SQL Editor**, run each file in `supabase/migrations/` in filename order:
1. `…000100_helpers_and_admin_users.sql` 2. `…000200_site_settings_services_categories.sql` 3. `…000300_projects_and_images.sql` 4. `…000400_inquiries.sql` 5. `…000500_public_views.sql` 6. `…000600_storage_buckets.sql` 7. `…000700_seed_structure.sql`
Run each once; they are not idempotent. After step 6 confirm in **Storage** that `project-media-public` (Public) and `project-media-private` (not public) exist.
The seed adds the five services (unpublished, titles only) and two EMPTY contact settings. It adds **no** projects, clients, categories, phone numbers or emails.

## 4. Disable public sign-ups (do this BEFORE creating the admin)
**Authentication → Sign In / Providers** (or "Settings"): turn **OFF** "Allow new users to sign up". Keep only Email enabled; ensure Anonymous sign-ins and any unused providers are off. Optionally require a strong minimum password length and plan to enable MFA for the admin.
Even if sign-up were left on, a stranger would not become admin: authorization is the single row in `public.admin_users` (and the table refuses a second row).

## 5. Create the single administrator manually
1. **Authentication → Users → Add user → Create new user**: enter the admin email and a strong unique password, tick **Auto Confirm User**.
2. Copy that user's **UUID** from the Users list.
3. **SQL Editor**: `insert into public.admin_users (user_id) values ('<ADMIN_USER_UUID>');`  (replace the placeholder with the real UUID).
4. Verify: `select * from public.admin_users;` → exactly one row. `select public.is_admin();` returns `false` in the SQL editor (no JWT) — that is expected; it is `true` only for requests authenticated as that user.
To replace the admin later: delete the row in the SQL editor, then insert the new user's UUID.

## 6. Manual verification against YOUR project — NOT EXECUTED by the author
Set `URL`, `ANON` (anon key). Expected results:
| Request | Expected |
|---|---|
| `GET $URL/rest/v1/public_projects?select=*` | 200, `[]` until you publish |
| `GET $URL/rest/v1/projects?select=*` | error, code `42501` (permission denied) |
| `GET $URL/rest/v1/inquiries?select=*` | error `42501` |
| `POST $URL/rest/v1/inquiries` body `{"name":"T","email":"t@example.com","message":"m","lang":"en"}` header `Prefer: return=minimal` | 201 |
| same POST adding `"status":"archived"` | error `42501` |
| `PATCH/DELETE $URL/rest/v1/inquiries` | error `42501` |
| `POST $URL/storage/v1/object/list/project-media-private` | no objects / denied |
| `POST $URL/auth/v1/signup` | rejected (sign-ups disabled) |
| Sign in as admin (`POST $URL/auth/v1/token?grant_type=password`), then `GET /rest/v1/projects` with the returned `access_token` | 200 |
All requests need headers `apikey: $ANON` and `Authorization: Bearer $ANON`. Also run Dashboard → **Advisors → Security**: it will flag `public_projects` and `public_project_images` as "security definer views". **This is intentional** (they hide private columns/rows from anonymous users); everything else should be clean.

## 6b. Admin sign-in check (Phase 6) — NOT EXECUTED by the author
After §4–§5 and with the frontend env vars set (local `npm run dev` or Netlify):
1. Open `/admin` while signed out → you are sent to `/admin/login`.
2. Sign in with a wrong password → generic "incorrect email or password"; no session is created.
3. Sign in as the admin → dashboard with your email in the header. Reload the page → still signed in. Open DevTools → Network: the app calls `GET /auth/v1/user` and `POST /rest/v1/rpc/is_admin` (response `true`).
4. In Authentication → Users create a second user (not in `admin_users`), sign in as that user → "not authorized", you are returned to the login page and no dashboard appears.
5. Sign out → login page; `/admin` is guarded again; Back does not reveal the dashboard.
6. With the admin's access token, `GET /rest/v1/admin_users` returns exactly one row; as the second user it returns `[]`; `POST /rest/v1/admin_users` is refused (`42501`).
Record the real results in HANDOFF.md. The browser stores the session in `localStorage` (`sb-<project-ref>-auth-token`); the project's JWT expiry should stay at the default (1 h).

## 7. Media workflow contract (implemented in Phase 7)
- Upload originals to `project-media-private` at `<project_id>/<file>`; record `project_images.storage_path`.
- On publish: copy each image to `project-media-public` at the same path, then set `project_images.public_path`. The database only allows writing to the public bucket for **published** projects.
- On unpublish/delete: delete the public copies and set `public_path = null`.
- Known limitation: public-bucket files are reachable by URL; between an unpublish and the cleanup a copy remains fetchable by someone who knows the URL. Phase 7 must make cleanup part of the unpublish action.

## 8. Local tests (optional, for developers)
`supabase/tests/run_local.sh` — applies migrations to a scratch PostgreSQL with a Supabase **stub** and runs 81 RLS checks. `supabase/tests/api/run_api.sh` — runs the typed API layer through PostgREST (30 checks). Prerequisites are listed in the script headers. These are NOT tests of a real Supabase project (see section 6).

## 9. Regenerating types
`database.types.ts` is hand-maintained. After linking a project you may run `supabase gen types typescript --linked` and merge, keeping the `I18nText`/`I18nList` refinements and non-null view columns.


## Contact settings and inquiry check (Phase 5, owner steps)
The Contact page reads two PUBLIC rows of `site_settings` (seeded as JSON `null`, so no CTA is shown until you set them; the Phase 8 admin will edit them, until then use the SQL editor):
- `contact_whatsapp` — a JSON **string** with the number in international format, e.g. `"+212 6 12 34 56 78"` (also accepted: `"00212…"`, digits only). A number without country code (`"0612…"`) is deliberately ignored.
- `contact_email` — a JSON string, e.g. `"hello@your-domain.tld"`.
Example (replace with YOUR real values; nothing is invented in the repo):
```sql
update public.site_settings set value = to_jsonb('+212 6 00 00 00 00'::text) where key = 'contact_whatsapp';
update public.site_settings set value = to_jsonb('you@your-domain.tld'::text) where key = 'contact_email';
```
End-to-end check on the REAL project (not yet done): open `/fr/contact?service=web-ecommerce`, send a message, then in the dashboard Table Editor confirm one `inquiries` row (`service_key = web-ecommerce`, `lang = fr`, `status = new`). Confirm the form shows no error and that the anon key cannot read `inquiries` (`select * from inquiries` as anon → permission denied).
