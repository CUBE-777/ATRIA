import { useI18n } from '../../i18n/I18nContext'
import { Button } from './Button'

/** Loading placeholder: skeleton blocks plus a polite status message for assistive technology. */
export function LoadingBlock({ count = 3 }: { count?: number }) {
  const { t } = useI18n()
  return (
    <div aria-busy="true">
      <p className="sr-only" role="status">
        {t.common.loading}
      </p>
      <ul className="tile-grid" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <li key={index} className="tile skeleton" />
        ))}
      </ul>
    </div>
  )
}

export function ErrorNotice({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n()
  return (
    <div className="status-notice" role="alert">
      <p className="status-notice__title">{t.common.errorTitle}</p>
      <p>{t.common.errorBody}</p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        {t.common.retry}
      </Button>
    </div>
  )
}
