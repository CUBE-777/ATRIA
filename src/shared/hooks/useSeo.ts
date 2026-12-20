import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { LANGUAGES, DEFAULT_LANG } from '../../i18n/config'
import { useI18n } from '../../i18n/I18nContext'
import { switchLangPath } from '../../i18n/paths'

const MARK = 'data-atria-seo'

function addTag(name: 'meta' | 'link', attrs: Record<string, string>): void {
  const el = document.createElement(name)
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value)
  el.setAttribute(MARK, '')
  document.head.appendChild(el)
}

/**
 * Per-page, per-language SEO metadata: <title>, description, canonical, hreflang alternates
 * (+ x-default = Arabic) and basic Open Graph tags. Client-rendered (see ARCHITECTURE.md §3;
 * prerendering is a Phase 9 decision). Tags it adds are removed when the page unmounts.
 */
export function useSeo({ title, description }: { title: string; description: string }): void {
  const { lang, t } = useI18n()
  const { pathname } = useLocation()

  useEffect(() => {
    const origin = window.location.origin
    const url = (path: string) => `${origin}${path}`
    const canonical = url(pathname)

    const previousTitle = document.title
    document.title = title
    document.querySelectorAll('meta[name="description"]').forEach((el) => el.remove())

    addTag('meta', { name: 'description', content: description })
    addTag('link', { rel: 'canonical', href: canonical })
    for (const code of LANGUAGES) {
      addTag('link', { rel: 'alternate', hreflang: code, href: url(switchLangPath(pathname, code)) })
    }
    addTag('link', {
      rel: 'alternate',
      hreflang: 'x-default',
      href: url(switchLangPath(pathname, DEFAULT_LANG)),
    })
    addTag('meta', { property: 'og:type', content: 'website' })
    addTag('meta', { property: 'og:site_name', content: t.brand.fullName })
    addTag('meta', { property: 'og:title', content: title })
    addTag('meta', { property: 'og:description', content: description })
    addTag('meta', { property: 'og:url', content: canonical })

    return () => {
      document.querySelectorAll(`[${MARK}]`).forEach((el) => el.remove())
      document.title = previousTitle
    }
  }, [title, description, pathname, lang, t.brand.fullName])
}
