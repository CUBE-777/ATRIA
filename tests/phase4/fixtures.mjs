// TEST FIXTURES ONLY. Synthetic data used to drive the browser tests through a mocked Supabase REST
// API. None of this is project content and none of it is shipped in the app.
const img = (id, project, path, alt = {}, width = 1600, height = 1000, sort = 1) => ({
  id, project_id: project, public_path: path, alt, sort_order: sort, width, height,
})

export const categories = [
  { id: 'c-web', slug: 'web', name: { ar: 'مواقع ويب', fr: 'Sites web', en: 'Web' }, sort_order: 1 },
  { id: 'c-brand', slug: 'branding', name: { ar: 'هوية بصرية', fr: 'Identité visuelle', en: 'Branding' }, sort_order: 2 },
  // No French name: must not appear as a French filter (no cross-language fallback).
  { id: 'c-print', slug: 'print', name: { ar: 'مطبوعات', en: 'Print' }, sort_order: 3 },
  // Category without any published project: must never appear as a filter.
  { id: 'c-empty', slug: 'empty', name: { ar: 'فارغة', fr: 'Vide', en: 'Empty' }, sort_order: 4 },
]

const base = { challenge: {}, solution: {}, deliverables: {}, technologies: [], project_url: null, client_name: null }

export const projects = [
  {
    ...base, id: 'p1', slug: 'alpha-site', category_id: 'c-web', sort_order: 1, published_at: '2026-01-04T00:00:00Z',
    cover_image_id: 'i1b',
    title: { ar: 'موقع ألفا', fr: 'Site Alpha', en: 'Alpha Site' },
    description: {
      ar: 'وصف الفقرة الأولى.\n\nوصف الفقرة الثانية.',
      fr: 'Description premier paragraphe.\n\nDescription second paragraphe.',
      en: 'Description first paragraph.\n\nDescription second paragraph.',
    },
    challenge: { ar: 'نص التحدي', fr: 'Texte du défi', en: 'Challenge text' },
    solution: { ar: 'نص الحل', fr: 'Texte de la solution', en: 'Solution text' },
    deliverables: { ar: ['مخرج أول', 'مخرج ثان'], fr: ['Livrable un', 'Livrable deux'], en: ['Deliverable one', 'Deliverable two'] },
    technologies: ['React', 'Vite'],
    project_url: 'https://example.com/alpha',
    client_name: 'Test Client',
  },
  {
    ...base, id: 'p2', slug: 'beta-brand', category_id: 'c-brand', sort_order: 2, published_at: '2026-01-03T00:00:00Z',
    cover_image_id: null,
    title: { ar: 'هوية بيتا', fr: 'Identité Bêta', en: 'Beta Brand' },
    description: { ar: 'وصف بيتا', fr: 'Description bêta', en: 'Beta description' },
    project_url: 'javascript:alert(1)', // must never become a link
  },
  {
    ...base, id: 'p3', slug: 'gamma-print', category_id: 'c-print', sort_order: 3, published_at: '2026-01-02T00:00:00Z',
    cover_image_id: 'i3',
    title: { ar: 'مطبوعات غاما', fr: 'Impression Gamma', en: 'Gamma Print' },
    description: { ar: 'وصف غاما', fr: 'Description gamma', en: 'Gamma description' },
  },
  {
    ...base, id: 'p4', slug: 'delta-web', category_id: 'c-web', sort_order: 4, published_at: '2026-01-01T00:00:00Z',
    cover_image_id: null,
    title: { ar: 'ويب دلتا', fr: 'Web Delta', en: 'Delta Web' },
    description: { ar: 'وصف دلتا', fr: 'Description delta', en: 'Delta description' },
  },
  {
    // Title only in Arabic: skipped on fr/en (never shown in another language).
    ...base, id: 'p5', slug: 'epsilon-ar-only', category_id: 'c-web', sort_order: 5, published_at: '2025-12-01T00:00:00Z',
    cover_image_id: null,
    title: { ar: 'مشروع عربي فقط' },
    description: { ar: 'وصف' },
  },
]

export const images = [
  img('i1a', 'p1', 'p1/first.webp', { ar: 'صورة أولى', fr: 'Première image', en: 'First image' }, 1600, 1000, 1),
  img('i1b', 'p1', 'p1/second.webp', { ar: 'صورة ثانية', fr: 'Deuxième image', en: 'Second image' }, 1200, 1200, 2),
  img('i3', 'p3', 'broken/missing.webp', {}, 800, 600, 1), // the file 404s: placeholder expected
  img('i4', 'p4', 'p4/no-dims.webp', {}, null, null, 1), // no alt, no dimensions
]

export const EXPECT = {
  // visible cards on /portfolio per language (p5 has an Arabic title only)
  cards: { ar: 5, fr: 4, en: 4 },
  // filter buttons incl. "All" (print has no French name; "empty" never shows)
  filters: { ar: 4, fr: 3, en: 4 },
  webCards: { ar: 3, fr: 2, en: 2 },
}
