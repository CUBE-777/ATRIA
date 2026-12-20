import { useLayoutEffect, useMemo, type ReactNode } from 'react'
import { LANG_META, type Lang } from './config'
import { I18nContext } from './I18nContext'
import { translations } from './translations'

export function I18nProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const dir = LANG_META[lang].dir

  useLayoutEffect(() => {
    const root = document.documentElement
    root.lang = lang
    root.dir = dir
  }, [lang, dir])

  const value = useMemo(() => ({ lang, dir, t: translations[lang] }), [lang, dir])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
