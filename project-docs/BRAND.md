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
- Arabic: Montserrat has NO Arabic glyphs. Pair with an Arabic font of similar geometric feel. **Proposed (to confirm in Phase 1): IBM Plex Sans Arabic**; alternatives: Noto Kufi Arabic, Cairo. Apply per `lang`/`dir` via CSS variable `--font-sans`.
- Self-host font subsets (`font-display: swap`) to avoid third-party requests and layout shift.
- Scale (rem, modular ~1.25): 0.875 · 1 · 1.125 · 1.25 · 1.5 · 2 · 2.5 · 3.5. Body line-height 1.6 (Arabic 1.8); headings 1.15–1.25. No letter-spacing on Arabic.
- Spacing: 4px base grid (4, 8, 12, 16, 24, 32, 48, 64, 96, 128).

## Visual Principles
Strong hierarchy · generous whitespace · flat geometry · consistent spacing · real project imagery as the visual hero · subtle purposeful motion (fade/translate ≤ 300ms) · respect `prefers-reduced-motion`.

## Avoid
Excessive gradients, 3D effects, heavy glow/shadows, template look, decorative animation, cluttered layouts, stock-photo clichés presented as client work.

## RTL/LTR Usage
Use CSS logical properties (`margin-inline-start`, `padding-inline`, `inset-inline`), mirror directional icons (arrows, chevrons), do not mirror logo/photos/numerals. Test every component in both directions.
