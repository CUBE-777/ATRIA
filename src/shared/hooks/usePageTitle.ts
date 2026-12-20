import { useEffect } from 'react'
import { useI18n } from '../../i18n/I18nContext'

export function usePageTitle(title: string): void {
  const { t } = useI18n()
  const brand = t.brand.name
  useEffect(() => {
    document.title = `${title} | ${brand}`
  }, [title, brand])
}
