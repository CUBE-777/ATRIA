import type { I18nText, Json } from '../lib/supabase/database.types'
import { localize, type PublicService } from '../lib/api'
import type { Lang } from '../i18n/config'
import type { Translations } from '../i18n/locales/en'
import { SERVICE_KEYS, SERVICE_SLUGS, type ServiceKey } from './content'

/** A service as displayed on the public pages (database copy when available, else default copy). */
export interface ServiceView {
  id: string
  /** `services.slug`: used for the inquiry pathway (`?service=`) and stored as `inquiries.service_key`. */
  slug: string
  key: ServiceKey | null
  title: string
  summary: string
  description: string | null
  includes: string[]
  /** True while the copy comes from the built-in placeholder text awaiting owner review. */
  isDraft: boolean
}

/**
 * Builds the service list. Default copy (translations) is used for the five known services;
 * published database rows override title/summary/description for the current language only
 * (no cross-language fallback). Services the admin adds later are appended.
 */
export function buildServices(lang: Lang, t: Translations, rows: PublicService[] | null): ServiceView[] {
  const bySlug = new Map((rows ?? []).map((row) => [row.slug, row]))

  const known = SERVICE_KEYS.map((key): ServiceView => {
    const details = t.services.details[key]
    const row = bySlug.get(SERVICE_SLUGS[key])
    const summary = row ? localize(row.summary, lang) : null
    const description = row ? localize(row.description, lang) : null
    const hasOwnerCopy = summary !== null || description !== null
    return {
      id: key,
      slug: SERVICE_SLUGS[key],
      key,
      title: (row && localize(row.title, lang)) ?? t.serviceNames[key],
      summary: summary ?? (hasOwnerCopy ? '' : details.summary),
      description,
      includes: hasOwnerCopy ? [] : Object.values(details.includes),
      isDraft: !hasOwnerCopy,
    }
  })

  const knownSlugs = new Set(Object.values(SERVICE_SLUGS))
  const extra = (rows ?? [])
    .filter((row) => !knownSlugs.has(row.slug))
    .flatMap((row): ServiceView[] => {
      const title = localize(row.title, lang)
      if (!title) return []
      return [
        {
          id: row.slug,
          slug: row.slug,
          key: null,
          title,
          summary: localize(row.summary, lang) ?? '',
          description: localize(row.description, lang),
          includes: [],
          isDraft: false,
        },
      ]
    })

  return [...known, ...extra]
}

/** Reads an optional multilingual text setting ({ar,fr,en}) for ONE language, or null. */
export function readI18nSetting(settings: Record<string, Json> | null, key: string, lang: Lang): string | null {
  const value = settings?.[key]
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  return localize(value as I18nText, lang)
}
