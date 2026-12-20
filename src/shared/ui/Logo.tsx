import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { localePath } from '../../i18n/paths'

/** TEMPORARY text wordmark. The final geometric A monogram is not yet designed. */
export function Logo({ inverse = false }: { inverse?: boolean }) {
  const { lang, t } = useI18n()
  return (
    <Link
      to={localePath(lang)}
      className={inverse ? 'logo logo--inverse' : 'logo'}
      aria-label={t.brand.fullName}
    >
      <span dir="ltr" lang="en">
        {t.brand.name}
      </span>
    </Link>
  )
}
