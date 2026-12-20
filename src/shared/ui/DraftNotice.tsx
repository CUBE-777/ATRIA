import { useI18n } from '../../i18n/I18nContext'

/** Marks copy that is placeholder text awaiting owner review (easy to find: `data-placeholder`). */
export function DraftNotice() {
  const { t } = useI18n()
  return (
    <p className="notice" role="note" data-placeholder="copy">
      {t.common.draftNotice}
    </p>
  )
}

export function DraftBadge() {
  const { t } = useI18n()
  return (
    <span className="badge" data-placeholder="copy">
      {t.common.draftBadge}
    </span>
  )
}
