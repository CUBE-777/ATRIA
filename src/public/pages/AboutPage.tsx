import { useI18n } from '../../i18n/I18nContext'
import { usePageTitle } from '../../shared/hooks/usePageTitle'
import { Container } from '../../shared/ui/Container'
import { PageHeader } from '../../shared/ui/PageHeader'
import { PlaceholderNotice } from '../../shared/ui/PlaceholderNotice'

export function AboutPage() {
  const { t } = useI18n()
  usePageTitle(t.about.title)
  return (
    <>
      <PageHeader title={t.about.title} intro={t.about.intro} />
      <section className="section">
        <Container>
          <PlaceholderNotice />
        </Container>
      </section>
    </>
  )
}
