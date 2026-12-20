-- ATRIA Phase 2 / 07 — structural seed (NO projects, clients, categories or contact details)
-- Service names come from the project specification (PROJECT.md). Rows start UNPUBLISHED with no
-- descriptions; the admin completes and publishes them in a later phase.
insert into public.services (slug, sort_order, title, is_published) values
  ('design-branding',        1, '{"ar":"التصميم والهوية البصرية","fr":"Design et identité visuelle","en":"Design & Branding"}', false),
  ('printing-solutions',     2, '{"ar":"حلول الطباعة","fr":"Solutions d’impression","en":"Printing Solutions"}', false),
  ('web-ecommerce',          3, '{"ar":"الويب والتجارة الإلكترونية","fr":"Web et e-commerce","en":"Web & E-commerce"}', false),
  ('business-digitalization',4, '{"ar":"رقمنة الأعمال","fr":"Digitalisation des entreprises","en":"Business Digitalization"}', false),
  ('media-marketing',        5, '{"ar":"الإعلام والتسويق","fr":"Médias et marketing","en":"Media & Marketing"}', false)
on conflict (slug) do nothing;

-- Configurable contact settings: keys exist but are EMPTY (JSON null). Nothing is invented.
insert into public.site_settings (key, value, is_public) values
  ('contact_whatsapp', 'null'::jsonb, true),
  ('contact_email',    'null'::jsonb, true)
on conflict (key) do nothing;
