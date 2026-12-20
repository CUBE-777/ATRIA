# ATRIA — PROJECT OVERVIEW

## 1. Summary
**ATRIA Digital & Creative Studio** — tagline *Design. Build. Elevate.* A multidisciplinary studio website (AR/FR/EN) that builds credibility, showcases genuine work, explains services, and converts visitors into inquiries.

## 2. Business Objectives
1. Establish a premium, credible brand presence.
2. Showcase REAL portfolio work only.
3. Explain the five services clearly.
4. Convert visitors to inquiries (WhatsApp, form, email).
5. Let one admin update content without code changes.
6. Run within free tiers (Supabase, Netlify).

## 3. Target Audience
SMEs, entrepreneurs, local shops, organizations. Sectors: restaurants/cafés, barbershops/salons, clothing stores, perfume shops, grocery stores, others. **Not restaurant-only positioning.**

## 4. Services
1. Design & Branding
2. Printing Solutions
3. Web & E-commerce
4. Business Digitalization
5. Media & Marketing

## 5. Languages
- `ar` (DEFAULT, RTL), `fr` (LTR), `en` (LTR).
- First visit → Arabic. Selection persisted. Language-aware URLs (`/ar/...`, `/fr/...`, `/en/...`) and per-language SEO metadata.
- All public content AND admin UI fully translated. No unintended language mixing (missing translation = visible fallback flagged in dev, never silent mixing).

## 6. Pages
Home · Services · Solutions · Portfolio · Portfolio Project Details · About · Contact (+ Admin, separate, noindex).

| Page | Purpose |
|---|---|
| Home | Hero, services overview, featured published projects, CTA |
| Services | The five services in detail, inquiry CTA per service |
| Solutions | Sector-oriented solutions (restaurants, salons, shops, etc.) |
| Portfolio | Published projects, category filter |
| Project Details | Title, category, client (if publishable), description, challenge, solution, deliverables, media, technologies, URL |
| About | Studio story/values (content supplied by owner; nothing fabricated) |
| Contact | Form, WhatsApp, email, service inquiry pathway |

## 7. Functional Requirements
### Public
- FR-P1 Language switcher in main nav; direction switches (RTL/LTR) across all components.
- FR-P2 Portfolio shows only `published` projects; category filtering.
- FR-P3 Contact form with validation, spam protection, loading/success/error states.
- FR-P4 WhatsApp and email links built from configurable settings.
- FR-P5 Empty/loading/error states on every data view.
- FR-P6 Responsive, mobile-first navigation.

### Admin (single administrator)
- FR-A1 Secure login; protected routes.
- FR-A2 Projects: create, edit, publish, unpublish, delete.
- FR-A3 Categories: manage (multilingual names).
- FR-A4 Images: upload, reorder, delete, set cover.
- FR-A5 Edit service descriptions (multilingual).
- FR-A6 Edit selected site content/settings (contact details, hero text, about text, SEO defaults).
- FR-A7 Admin UI in ar/fr/en.

## 8. Content Integrity Rules
- Never fabricate clients, testimonials, statistics, results.
- No private client info without permission (`client_publishable` flag).
- Never invent phone numbers, emails, addresses — all contact data comes from `site_settings`; empty setting ⇒ the related CTA is hidden.

## 9. Out of Scope (v1)
Online payments, client accounts, complex booking, CRM, automated marketing, advanced analytics. Future versions may revisit.

## 10. Non-Functional
Performance (optimized images, lazy loading), SEO (semantic HTML, multilingual metadata), accessibility (WCAG AA target, `prefers-reduced-motion`), security (RLS, no service-role key in frontend), free-tier compatibility, minimal dependencies.
