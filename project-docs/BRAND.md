# ATRIA — BRAND

## Identity
- Name: ATRIA · Full: ATRIA Digital & Creative Studio · Tagline: Design. Build. Elevate.
- Personality: premium, modern, minimal, confident.
- Visual style: flat design, clean geometry, strong typography, generous whitespace.

## Logo Direction
Simple geometric **A monogram** (triangular/apex form, constant stroke, no gradients/shadows). Deliverables (later phase): SVG monogram, SVG wordmark lockup, mono-white and mono-black variants, favicon. Logo is not designed in Phase 0; placeholder text wordmark "ATRIA" in Montserrat is used until supplied.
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

## Phase 7 — Brand groundwork (awaiting approval)
- Concepts in `brand-previews/`: A Facet, B Ascent, C Apex. None approved; the app still uses the text wordmark.
- Reference board adds slate `#1F2937`. Fonts: Montserrat (fr/en), IBM Plex Sans Arabic (ar).
- Opt-in primitives: `src/styles/design-system.css` (`ds-*`, `data-theme='atria-dark'`).
- Contrast: blue on #0B0F14 is about 3.7:1 (large text/graphics only); gray #94A3B8 is not for text on white.
- Open: logo choice; dark vs current light public site; Arabic tagline wording.
