import { useI18n } from '../../i18n/I18nContext'

export function PlaceholderNotice() {
  const { t } = useI18n()
  return (
    <p className="notice" role="note">
      {t.common.placeholderNotice}
    </p>
  )
}
