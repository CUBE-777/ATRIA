import type { Translations } from '../i18n/locales/en'

export const SERVICE_KEYS = ['design', 'printing', 'web', 'digital', 'media'] as const
export const SECTOR_KEYS = [
  'restaurants',
  'salons',
  'clothing',
  'perfume',
  'grocery',
  'other',
] as const
export const PILLAR_KEYS = ['design', 'build', 'elevate'] as const
export const PRINCIPLE_KEYS = ['clarity', 'craft', 'consistency'] as const
export const APPROACH_KEYS = ['understand', 'design', 'build', 'deliver'] as const

export type ServiceKey = (typeof SERVICE_KEYS)[number]
export type SectorKey = (typeof SECTOR_KEYS)[number]
export type NavKey = keyof Translations['nav']

/** `services.slug` values seeded in supabase/migrations/…_seed_structure.sql, per UI service key. */
export const SERVICE_SLUGS: Record<ServiceKey, string> = {
  design: 'design-branding',
  printing: 'printing-solutions',
  web: 'web-ecommerce',
  digital: 'business-digitalization',
  media: 'media-marketing',
}

/** Which services are typically relevant for each business type (structure only, no claims). */
export const SECTOR_SERVICES: Record<SectorKey, readonly ServiceKey[]> = {
  restaurants: ['design', 'printing', 'web', 'media'],
  salons: ['design', 'printing', 'media'],
  clothing: ['design', 'web', 'media'],
  perfume: ['design', 'printing', 'web'],
  grocery: ['printing', 'digital', 'media'],
  other: [],
}
