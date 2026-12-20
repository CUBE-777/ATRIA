import { createContext, useContext } from 'react'
import type { Dir, Lang } from './config'
import type { Translations } from './locales/en'

export interface I18nValue {
  lang: Lang
  dir: Dir
  t: Translations
}

export const I18nContext = createContext<I18nValue | null>(null)

export function useI18n(): I18nValue {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n must be used inside <I18nProvider>')
  return value
}
