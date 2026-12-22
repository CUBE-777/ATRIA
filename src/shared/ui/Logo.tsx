import { Link } from 'react-router-dom'
import { useI18n } from '../../i18n/I18nContext'
import { localePath } from '../../i18n/paths'
import { MARK_PATH, WORD_PATH } from '../brand/logoPaths'

/** Draft horizontal lockup, pending owner approval. Never mirrored in RTL. */
export function Logo({ inverse = false }: { inverse?: boolean }) {
  const { lang, t } = useI18n()
  return (
    <Link
      to={localePath(lang)}
      className={inverse ? 'logo logo--inverse' : 'logo'}
      aria-label={t.brand.fullName}
    >
      <svg viewBox="0 0 316 100" width="101" height="32" aria-hidden="true" focusable="false">
        <path fill="var(--color-blue)" d={MARK_PATH} />
        <path transform="translate(120 28)" fill="none" stroke="currentColor" strokeWidth="7" d={WORD_PATH} />
      </svg>
    </Link>
  )
}
