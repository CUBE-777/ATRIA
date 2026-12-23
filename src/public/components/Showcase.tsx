import { useI18n } from '../../i18n/I18nContext'
import { Container } from '../../shared/ui/Container'

/** ATRIA's own identity applied to print and web. These are brand studies, not client work. */
export function Showcase() {
  const { t } = useI18n()
  const { design, printing } = t.services.details
  return (
    <section className="showcase">
      <Container className="showcase__grid">
        <figure className="shot shot--identity">
          <div className="shot__stage"><img src="/brand/atria-primary.svg" alt="" loading="lazy" /></div>
          <figcaption>{design.includes.identity}</figcaption>
        </figure>
        <figure className="shot shot--cards">
          <div className="shot__stage">
            <span className="paper paper--back"><img src="/brand/atria-mark-mono-white.svg" alt="" /></span>
            <span className="paper paper--front"><img src="/brand/atria-horizontal-on-light.svg" alt="" /></span>
          </div>
          <figcaption>{printing.includes.stationery}</figcaption>
        </figure>
        <figure className="shot shot--poster">
          <div className="shot__stage">
            <span className="poster" dir="ltr">
              <b>Design.<br />Build.<br />Elevate.</b>
              <img src="/brand/atria-mark-mono-white.svg" alt="" />
            </span>
          </div>
          <figcaption>{printing.includes.signage}</figcaption>
        </figure>
      </Container>
    </section>
  )
}
