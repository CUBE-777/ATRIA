import { useEffect } from 'react'
import { DEFAULT_LANG } from '../i18n/config'
import { useI18n } from '../i18n/I18nContext'
import { I18nProvider } from '../i18n/I18nProvider'
import { usePageTitle } from '../shared/hooks/usePageTitle'
import { PageHeader } from '../shared/ui/PageHeader'

/** Reserved route (/admin/*). No authentication or dashboard until Phase 6. */
function AdminPlaceholder() {
  const { t } = useI18n()
  usePageTitle(t.admin.title)
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])
  return (
    <main>
      <PageHeader title={t.admin.title} intro={t.admin.body} />
    </main>
  )
}

export function AdminReserved() {
  return (
    <I18nProvider lang={DEFAULT_LANG}>
      <AdminPlaceholder />
    </I18nProvider>
  )
}
