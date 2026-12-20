import type { Lang } from '../../i18n/config'
import type { I18nList, I18nText } from '../supabase/database.types'

/** Text for ONE language. Deliberately no cross-language fallback (never mix languages silently). */
export function localize(value: I18nText | null | undefined, lang: Lang): string | null {
  const text = value?.[lang]
  return text && text.trim() ? text : null
}

export function localizeList(value: I18nList | null | undefined, lang: Lang): string[] {
  return value?.[lang] ?? []
}
