import { useState } from 'react'
import { useI18n } from '../../i18n/I18nContext'
import type { ImageView } from '../portfolio'

/**
 * Lazy-loaded public project image. If the file cannot be loaded (deleted, blocked, offline) a
 * neutral placeholder is shown instead of a broken-image icon; width/height (when known) reserve
 * the space to avoid layout shift.
 */
export function MediaImage({ image, className }: { image: ImageView; className?: string }) {
  const { t } = useI18n()
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  if (failedUrl === image.url) {
    return (
      <div className="media-fallback" role="img" aria-label={image.alt}>
        <span>{t.project.imageUnavailable}</span>
      </div>
    )
  }
  return (
    <img
      className={className}
      src={image.url}
      alt={image.alt}
      width={image.width ?? undefined}
      height={image.height ?? undefined}
      loading="lazy"
      decoding="async"
      onError={() => setFailedUrl(image.url)}
    />
  )
}
