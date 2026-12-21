# Phase 5 tests (Contact & Conversion)

* `unit.mjs` — pure logic in `src/public/contact.ts` (validation, honeypot detection, WhatsApp/email setting parsing, service options). No browser, no network.
* `run.mjs` — real headless Chromium (Playwright) against production builds, with a **MOCKED Supabase REST API** (`mock.mjs`, synthetic `example.test` contact data). Covers ar/fr/en: structure and a11y wiring, validation, success request shape (no RETURNING/`select`), duplicate-submit burst, honeypot, API/network errors, service pathway (incl. language switch), CTA visibility matrix, Supabase-not-configured build, site-wide CTAs, responsive/RTL layout, reduced motion, axe (all rules incl. contrast), lazy-loading boundary.
* **Not proven here:** anything about a real Supabase project (real RLS, real flood guard, real PostgREST error bodies, CORS). The mock returns PostgREST-shaped errors (`P0001`, `23514`, 500, aborted request) that were written from the documented behaviour, not captured from a real server.

```bash
TOOLS=/some/scratch/dir && mkdir -p $TOOLS && (cd $TOOLS && npm init -y && npm i esbuild axe-core playwright)   # + a Chromium
npx vite build --outDir $TOOLS/dist-plain --emptyOutDir
VITE_SUPABASE_URL=https://mock.supabase.test VITE_SUPABASE_ANON_KEY=mock-anon-key npx vite build --outDir $TOOLS/dist-mock --emptyOutDir
ATRIA_TOOLS=$TOOLS node tests/phase5/unit.mjs
ATRIA_TOOLS=$TOOLS ATRIA_DIST_MOCK=$TOOLS/dist-mock ATRIA_DIST_PLAIN=$TOOLS/dist-plain ATRIA_SHOTS=$TOOLS/shots node tests/phase5/run.mjs
# optional: ATRIA_LANGS=ar,en to run a subset (needs ≥2 languages)
```
Ports 4811/4812 are used by the static servers.
