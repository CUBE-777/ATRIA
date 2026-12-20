# Phase 4 browser tests (Portfolio)

Real headless Chromium (Playwright) driving a production build of the app against a **mocked Supabase
REST API** (network-level mock in `lib.mjs`, synthetic data in `fixtures.mjs`).

* Proves: Portfolio list, category filter (ar/fr/en), details page, gallery, image fallbacks, 404 for
  unknown slugs, Home featured block, loading/empty/error/retry states, "Supabase not configured"
  behaviour, language purity, RTL/LTR layout, no horizontal overflow at 375/768/1280, axe (incl. colour contrast).
* Does NOT prove: anything about a real Supabase project, real RLS, real Storage or real images.
  The mock cannot test that unpublished rows are hidden: that is the database's job (see `supabase/tests`).

Nothing here is added to `package.json`; install the tools outside the repo (or with `--no-save`).

```bash
TOOLS=/some/scratch/dir && mkdir -p $TOOLS && (cd $TOOLS && npm init -y && npm i esbuild axe-core playwright)
# playwright + a Chromium must be available (`npx playwright install chromium`)
npx vite build --outDir $TOOLS/dist-plain --emptyOutDir
VITE_SUPABASE_URL=https://mock.supabase.test VITE_SUPABASE_ANON_KEY=mock-anon-key \
  npx vite build --outDir $TOOLS/dist-mock --emptyOutDir
ATRIA_TOOLS=$TOOLS ATRIA_DIST_MOCK=$TOOLS/dist-mock ATRIA_DIST_PLAIN=$TOOLS/dist-plain \
  ATRIA_SHOTS=$TOOLS/shots node tests/phase4/run.mjs
```

Ports 4801/4802 are used by the built-in static servers. `ATRIA_SHOTS` is optional (full-page
screenshots at 375/768/1280).
