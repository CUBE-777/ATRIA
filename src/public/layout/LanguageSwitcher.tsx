import { Link, useLocation } from 'react-router-dom'
import { LANGUAGES, LANG_META, storeLang } from '../../i18n/config'
import { useI18n } from '../../i18n/I18nContext'
import { switchLangPath } from '../../i18n/paths'

export function LanguageSwitcher() {
  const { lang, t } = useI18n()
  const { pathname, search, hash } = useLocation()

  return (
    <div className="lang-switcher" role="group" aria-label={t.common.language}>
      {LANGUAGES.map((code) => (
        <Link
          key={code}
          to={`${switchLangPath(pathname, code)}${search}${hash}`}
          lang={code}
          hrefLang={code}
          aria-current={code === lang ? 'true' : undefined}
          onClick={() => storeLang(code)}
        >
          {LANG_META[code].nativeName}
        </Link>
      ))}
    </div>
  )
}
