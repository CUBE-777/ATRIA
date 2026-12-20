import { useI18n } from '../../i18n/I18nContext'
import { usePageTitle } from '../../shared/hooks/usePageTitle'
import { Container } from '../../shared/ui/Container'
import { PageHeader } from '../../shared/ui/PageHeader'
import { PlaceholderNotice } from '../../shared/ui/PlaceholderNotice'
import { CardList } from '../components/CardList'
import { SECTOR_KEYS } from '../content'

export function SolutionsPage() {
  const { t } = useI18n()
  usePageTitle(t.solutions.title)
  return (
    <>
      <PageHeader title={t.solutions.title} intro={t.solutions.intro} />
      <section className="section">
        <Container>
          <h2>{t.solutions.sectorsHeading}</h2>
          <CardList items={SECTOR_KEYS.map((key) => t.sectors[key])} />
          <PlaceholderNotice />
        </Container>
      </section>
    </>
  )
}
