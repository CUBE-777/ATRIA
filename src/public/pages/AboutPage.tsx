import { useI18n } from '../../i18n/I18nContext'
import { ROUTES, localePath } from '../../i18n/paths'
import { useSeo } from '../../shared/hooks/useSeo'
import { Container } from '../../shared/ui/Container'
import { DraftBadge, DraftNotice } from '../../shared/ui/DraftNotice'
import { PageHeader } from '../../shared/ui/PageHeader'
import { ErrorNotice } from '../../shared/ui/StatusNotice'
import { CtaBand } from '../components/CtaBand'
import { FeatureGrid } from '../components/FeatureGrid'
import { APPROACH_KEYS, PRINCIPLE_KEYS } from '../content'
import { useSettings } from '../hooks/useRemoteData'
import { readI18nSetting } from '../services'

export function AboutPage() {
  const { lang, t } = useI18n()
  useSeo(t.seo.about)
  const { state, retry } = useSettings()

  // Optional owner-written story from the public `about_text` setting (Phase 8 will let the admin edit it).
  const ownerStory = state.status === 'ready' ? readI18nSetting(state.data, 'about_text', lang) : null
  const paragraphs = ownerStory ? ownerStory.split(/\n\s*\n/).filter((part) => part.trim()) : []

  return (
    <>
      <PageHeader title={t.about.title} intro={t.about.intro} />

      <section className="section" aria-labelledby="story-heading">
        <Container>
          <h2 id="story-heading">{t.about.storyHeading}</h2>
          {state.status === 'loading' ? (
            <div aria-busy="true">
              <p className="sr-only" role="status">
                {t.common.loading}
              </p>
              <div className="skeleton skeleton--text" aria-hidden="true" />
            </div>
          ) : (
            <>
              {state.status === 'error' ? <ErrorNotice onRetry={retry} /> : null}
              {paragraphs.length > 0 ? (
                <div className="prose">
                  {paragraphs.map((text, index) => (
                    <p key={index}>{text}</p>
                  ))}
                </div>
              ) : (
                <div className="placeholder-block">
                  <DraftBadge />
                  <p>{t.about.storyBody}</p>
                </div>
              )}
            </>
          )}
        </Container>
      </section>

      <section className="section section--surface" aria-labelledby="principles-heading">
        <Container>
          <h2 id="principles-heading">{t.about.principlesHeading}</h2>
          <DraftNotice />
          <FeatureGrid
            items={PRINCIPLE_KEYS.map((key) => ({ id: key, ...t.about.principles[key] }))}
          />
        </Container>
      </section>

      <section className="section" aria-labelledby="approach-heading">
        <Container>
          <h2 id="approach-heading">{t.about.approachHeading}</h2>
          <FeatureGrid
            numbered
            items={APPROACH_KEYS.map((key) => ({ id: key, ...t.about.approach[key] }))}
          />
        </Container>
      </section>

      <CtaBand
        title={t.about.ctaTitle}
        body={t.about.ctaBody}
        to={localePath(lang, ROUTES.contact)}
        label={t.home.ctaContact}
      />
    </>
  )
}
