import { useCallback, useMemo, useState, type ReactNode } from 'react'
import type { Lang } from '../i18n/config'
import { I18nProvider } from '../i18n/I18nProvider'
import { AdminLangContext } from './AdminLangContext'
import { getInitialAdminLang, storeAdminLang } from './adminLang'

/** Reuses the public I18nProvider (translations, `<html lang dir>`); the language is a stored preference. */
export function AdminLangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(getInitialAdminLang)
  const setLang = useCallback((next: Lang) => {
    storeAdminLang(next)
    setLangState(next)
  }, [])
  const value = useMemo(() => ({ lang, setLang }), [lang, setLang])
  return (
    <AdminLangContext.Provider value={value}>
      <I18nProvider lang={lang}>{children}</I18nProvider>
    </AdminLangContext.Provider>
  )
}
