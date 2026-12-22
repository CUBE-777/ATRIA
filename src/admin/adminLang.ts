import { DEFAULT_LANG, getStoredLang, isLang, type Lang } from '../i18n/config'

// The admin area has no /:lang prefix, so its language is a preference. Stored ONLY after an explicit
// choice with the admin switcher. Falls back to the public-site choice, then Arabic (default).
const STORAGE_KEY = 'atria.admin.lang'

export function getInitialAdminLang(): Lang {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    if (isLang(value)) return value
  } catch {
    // storage unavailable
  }
  return getStoredLang() ?? DEFAULT_LANG
}

export function storeAdminLang(lang: Lang): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    // keep working with the in-memory choice
  }
}
