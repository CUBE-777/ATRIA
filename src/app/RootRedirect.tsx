import { Navigate } from 'react-router-dom'
import { DEFAULT_LANG, getStoredLang } from '../i18n/config'
import { localePath } from '../i18n/paths'

/** "/" → "/ar" on first visit; honours only a language explicitly chosen with the switcher. */
export function RootRedirect() {
  return <Navigate to={localePath(getStoredLang() ?? DEFAULT_LANG)} replace />
}
