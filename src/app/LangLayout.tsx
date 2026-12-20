import { Navigate, useParams } from 'react-router-dom'
import { DEFAULT_LANG, isLang } from '../i18n/config'
import { I18nProvider } from '../i18n/I18nProvider'
import { localePath } from '../i18n/paths'
import { PublicLayout } from '../public/layout/PublicLayout'

/** Validates the :lang segment and provides language + direction to the public site. */
export function LangLayout() {
  const { lang } = useParams()
  if (!isLang(lang)) return <Navigate to={localePath(DEFAULT_LANG)} replace />
  return (
    <I18nProvider lang={lang}>
      <PublicLayout />
    </I18nProvider>
  )
}
