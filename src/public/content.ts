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

export type ServiceKey = (typeof SERVICE_KEYS)[number]
export type SectorKey = (typeof SECTOR_KEYS)[number]
export type NavKey = keyof Translations['nav']
