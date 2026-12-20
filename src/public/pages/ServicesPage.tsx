import { useI18n } from '../../i18n/I18nContext'
import { usePageTitle } from '../../shared/hooks/usePageTitle'
import { Container } from '../../shared/ui/Container'
import { PageHeader } from '../../shared/ui/PageHeader'
import { PlaceholderNotice } from '../../shared/ui/PlaceholderNotice'
import { CardList } from '../components/CardList'
import { SERVICE_KEYS } from '../content'

export function ServicesPage() {
  const { t } = useI18n()
  usePageTitle(t.services.title)
  return (
    <>
      <PageHeader title={t.services.title} intro={t.services.intro} />
      <section className="section">
        <Container>
          <CardList items={SERVICE_KEYS.map((key) => t.serviceNames[key])} />
          <PlaceholderNotice />
        </Container>
      </section>
    </>
  )
}
