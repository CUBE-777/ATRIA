export const LANGUAGES = ['ar', 'fr', 'en'] as const
export type Lang = (typeof LANGUAGES)[number]
export type Dir = 'rtl' | 'ltr'

export const DEFAULT_LANG: Lang = 'ar'

export const LANG_META: Record<Lang, { dir: Dir; nativeName: string }> = {
  ar: { dir: 'rtl', nativeName: 'العربية' },
  fr: { dir: 'ltr', nativeName: 'Français' },
  en: { dir: 'ltr', nativeName: 'English' },
}

// Stores ONLY an explicit choice made with the language switcher.
// Browser language is never used to pick the language.
const STORAGE_KEY = 'atria.lang'

export function isLang(value: string | null | undefined): value is Lang {
  return !!value && (LANGUAGES as readonly string[]).includes(value)
}

export function getStoredLang(): Lang | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    return isLang(value) ? value : null
  } catch {
    return null
  }
}

export function storeLang(lang: Lang): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    // Storage may be unavailable (private mode); the URL still carries the language.
  }
}
