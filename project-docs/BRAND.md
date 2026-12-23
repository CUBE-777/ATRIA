# ATRIA — BRAND

## Identity
- Name: ATRIA · Full: ATRIA Digital & Creative Studio · Tagline: Design. Build. Elevate.
- Personality: premium, modern, minimal, confident.
- Visual style: flat design, clean geometry, strong typography, generous whitespace.

## Logo Direction
Simple geometric **A monogram** (triangular/apex form, constant stroke, no gradients/shadows). Deliverables (later phase): SVG monogram, SVG wordmark lockup, mono-white and mono-black variants, favicon. See Phase 7 below for the current draft.
Rules: clear space ≥ height of the monogram's crossbar zone (≈ 0.5× mark height); min size 24px (mark); never stretch, recolor outside palette, add effects.

## Color Palette
| Token | Hex | Role |
|---|---|---|
| `--color-black` | #0B0F14 | Dark backgrounds, primary text on light |
| `--color-blue` | #2563EB | Primary accent, CTAs, links |
| `--color-gray` | #94A3B8 | Secondary text on dark, borders, muted UI |
| `--color-white` | #FFFFFF | Light backgrounds, text on dark/blue |

### Contrast notes (to verify in implementation with a checker)
- White on #0B0F14: very high (AAA). #94A3B8 on #0B0F14: passes AA for body text.
- #2563EB on white: ≈5:1 (AA normal text). White on #2563EB: same ratio, AA.
- **#94A3B8 on white: ≈2.6:1 — FAILS AA for text.** Use gray on white only for decorative borders/icons; use a darker derived neutral (e.g. slate-600 `#475569`) for secondary text on light backgrounds. Any derived neutrals must be documented as tokens here before use.
- Blue on #0B0F14 for small text: verify; use for large text/UI components or lighten via an approved tint token.

## Typography
- Primary: **Montserrat** (Latin: en, fr). Weights: 400, 500, 600, 700 (limit to reduce payload).
- Arabic: Montserrat has NO Arabic glyphs. **DECIDED (Phase 1): IBM Plex Sans Arabic** for Arabic; Montserrat for French/English. Applied via `html:lang(ar) { --font-sans: var(--font-arabic) }` (Montserrat remains in the Arabic fallback stack). Wordmark always uses Montserrat.
- Self-hosted via `@fontsource` packages (bundled by Vite, `font-display: swap`). Subsets: Montserrat `latin` 400/500/600/700; IBM Plex Sans Arabic `arabic` 400/500/600/700. Browsers only download the files actually used.
- Scale (rem, modular ~1.25): 0.875 · 1 · 1.125 · 1.25 · 1.5 · 2 · 2.5 · 3.5. Body line-height 1.6 (Arabic 1.8); headings 1.15–1.25. No letter-spacing on Arabic.
- Spacing: 4px base grid (4, 8, 12, 16, 24, 32, 48, 64, 96, 128).

## Derived Tokens (implemented in `src/styles/tokens.css`)
| Token | Hex | Use |
|---|---|---|
| `--color-blue-hover` | #1D4ED8 | Hover of primary blue |
| `--color-text-muted` | #475569 | Secondary text on light backgrounds (≈7.5:1 on white) |
| `--color-border` | #E2E8F0 | Hairline borders on light |
| `--color-surface` | #F8FAFC | Subtle hover/surface on light |
| `--color-error` | #B91C1C | Form validation text/border on light backgrounds (≈6.5:1 on white; added in Phase 5) |
New derived tokens must be added here before use.

## Tagline Translations (OWNER REVIEW NEEDED)
EN: Design. Build. Elevate. · FR (proposed): Concevoir. Construire. Élever. · AR (proposed): صمّم. ابنِ. ارتقِ. The brand name stays in Latin script in all languages.

## Visual Principles
Strong hierarchy · generous whitespace · flat geometry · consistent spacing · real project imagery as the visual hero · subtle purposeful motion (fade/translate ≤ 300ms) · respect `prefers-reduced-motion`.

## Avoid
Excessive gradients, 3D effects, heavy glow/shadows, template look, decorative animation, cluttered layouts, stock-photo clichés presented as client work.

## RTL/LTR Usage
Use CSS logical properties (`margin-inline-start`, `padding-inline`, `inset-inline`), mirror directional icons (arrows, chevrons), do not mirror logo/photos/numerals. Test every component in both directions.

## Phase 7 — Visual identity (DRAFT, pending owner approval)
- Logo: concept A (Facet), flat, never mirrored. Assets: `public/brand/` (primary = stacked, horizontal, mark; on-light and mono variants), `public/favicon.svg`. Component paths: `src/shared/brand/logoPaths.ts`. To replace the logo, change both and the favicon.
- Theme: dark, following the reference board (supersedes light-background rules above). Background #0B0F14, surface #111823, border #263244, text #FFFFFF, muted #A7B4C8, small blue text #7AA7FF, error #F87171, buttons #2563EB.
- Type: Montserrat (fr/en), IBM Plex Sans Arabic (ar). Scale, spacing, radii, shadows: `src/styles/tokens.css`.
- Components and states: `src/styles/components.css`, `theme.css`, `src/admin/admin.css`. Reduced motion disables transitions and animations.
- Open: logo approval; dark theme approval; Arabic tagline wording.

## Phase 7.1: visual redesign, first pass (pending owner approval)

- New layer `src/styles/studio.css`; home page recomposed (brand-board hero, service index, stepped Design/Build/Elevate, sector list).
- Other public pages, header and footer restyled through CSS only. Colors, fonts and logo unchanged.
- Open: no visual/browser check at 375/768/1280/1440 or RTL; bespoke layouts for Solutions, About, Portfolio and Contact; admin restyle.
- Pre-existing: delete `src/admin/AdminReserved.tsx` (listed in DELETED_FILES.txt); it breaks typecheck.
