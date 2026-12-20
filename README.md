# ATRIA Digital & Creative Studio

Premium multilingual website (ar default / fr / en). React + Vite + TypeScript. See `project-docs/` (start with `HANDOFF.md`).

```
npm install
npm run dev        # local dev server
npm run typecheck  # TypeScript
npm run lint       # ESLint
npm run build      # typecheck + production build
```
Copy `.env.example` to `.env.local` when Supabase is introduced (Phase 2).

## Supabase (Phase 2)
Schema, RLS and storage live in `supabase/migrations/`. Setup and manual verification: `project-docs/SUPABASE_SETUP.md`. Local database tests: `supabase/tests/run_local.sh` (needs PostgreSQL ≥15 and psql).
