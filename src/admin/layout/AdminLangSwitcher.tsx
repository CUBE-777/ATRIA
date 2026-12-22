import { LANGUAGES, LANG_META } from '../../i18n/config'
import { useI18n } from '../../i18n/I18nContext'
import { useAdminLang } from '../AdminLangContext'

/** Same look as the public switcher; the admin has no /:lang prefix, so it sets a stored preference. */
export function AdminLangSwitcher() {
  const { t } = useI18n()
  const { lang, setLang } = useAdminLang()
  return (
    <div className="lang-switcher admin-lang" role="group" aria-label={t.common.language}>
      {LANGUAGES.map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-current={code === lang ? 'true' : undefined}
          onClick={() => setLang(code)}
        >
          {LANG_META[code].nativeName}
        </button>
      ))}
    </div>
  )
}
