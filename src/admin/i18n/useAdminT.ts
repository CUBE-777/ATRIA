import { useI18n } from '../../i18n/I18nContext'
import type { AdminTranslations } from './en'
import { adminTranslations } from './translations'

/** Admin strings for the current language (the shared `t` still provides brand/common strings). */
export function useAdminT(): AdminTranslations {
  const { lang } = useI18n()
  return adminTranslations[lang]
}
