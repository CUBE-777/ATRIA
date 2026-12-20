import { isLang, type Lang } from './config'

export const ROUTES = {
  home: '',
  services: '/services',
  solutions: '/solutions',
  portfolio: '/portfolio',
  about: '/about',
  contact: '/contact',
} as const

export const localePath = (lang: Lang, route: string = ROUTES.home): string => `/${lang}${route}`

/** Replace the language segment of a pathname, keeping the rest of the route. */
export function switchLangPath(pathname: string, target: Lang): string {
  const [, first, ...rest] = pathname.split('/')
  if (!isLang(first)) return localePath(target)
  return `/${[target, ...rest].join('/')}`
}
