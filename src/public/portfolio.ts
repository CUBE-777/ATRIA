/**
 * Pure view-model helpers for the Portfolio (no Supabase imports at runtime, so this file is safe
 * to use from pages in the main bundle). Text is localized for ONE language with no cross-language
 * fallback; anything missing in that language is simply not shown.
 */
import type { Lang } from '../i18n/config'
import { localize, localizeList } from '../lib/api/content'
import type { PublicCategory, PublicProject } from '../lib/api/public'
import type { I18nText } from '../lib/supabase/database.types'

/** A public image row resolved to a URL in the PUBLIC bucket (never a private storage path). */
export interface ProjectImage {
  id: string
  projectId: string
  url: string
  alt: I18nText
  width: number | null
  height: number | null
}

export interface PortfolioData {
  projects: PublicProject[]
  images: ProjectImage[]
}

export interface ProjectDetailData {
  project: PublicProject
  images: ProjectImage[]
}

export interface ImageView {
  id: string
  url: string
  alt: string
  width: number | null
  height: number | null
}

export interface ProjectCardView {
  id: string
  slug: string
  title: string
  description: string | null
  categoryId: string | null
  categoryName: string | null
  cover: ImageView | null
}

export interface CategoryFilter {
  id: string
  slug: string
  name: string
}

export interface ProjectView {
  id: string
  title: string
  description: string[]
  categoryName: string | null
  clientName: string | null
  challenge: string[]
  solution: string[]
  deliverables: string[]
  technologies: string[]
  projectUrl: string | null
  images: ImageView[]
}

const positive = (value: number | null): number | null => (value && value > 0 ? value : null)

function toView(image: ProjectImage, lang: Lang, fallbackAlt: string): ImageView {
  return {
    id: image.id,
    url: image.url,
    alt: localize(image.alt, lang) ?? fallbackAlt,
    width: positive(image.width),
    height: positive(image.height),
  }
}

/** Blank-line separated paragraphs (same convention as the `about_text` setting). */
export function paragraphs(text: string | null): string[] {
  return text ? text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean) : []
}

/** Cover = the image referenced by `cover_image_id` when it is public, otherwise the first public image. */
export function pickCover(project: PublicProject, images: ProjectImage[]): ProjectImage | null {
  const own = images.filter((image) => image.projectId === project.id)
  return own.find((image) => image.id === project.cover_image_id) ?? own[0] ?? null
}

/**
 * Cards for the projects that have a title in the CURRENT language (the database requires all three
 * languages for published projects; a card is skipped rather than shown in another language).
 */
export function buildProjectCards(
  lang: Lang,
  projects: PublicProject[],
  images: ProjectImage[],
  categories: PublicCategory[] | null,
): ProjectCardView[] {
  const categoryNames = new Map((categories ?? []).map((category) => [category.id, localize(category.name, lang)]))
  return projects.flatMap((project): ProjectCardView[] => {
    const title = localize(project.title, lang)
    if (!title) return []
    const cover = pickCover(project, images)
    return [
      {
        id: project.id,
        slug: project.slug,
        title,
        description: localize(project.description, lang),
        categoryId: project.category_id,
        categoryName: (project.category_id && categoryNames.get(project.category_id)) || null,
        cover: cover ? toView(cover, lang, title) : null,
      },
    ]
  })
}

/** Filters only for categories that have at least one visible project and a name in this language. */
export function buildCategoryFilters(
  lang: Lang,
  cards: ProjectCardView[],
  categories: PublicCategory[] | null,
): CategoryFilter[] {
  const used = new Set(cards.map((card) => card.categoryId))
  return (categories ?? []).flatMap((category): CategoryFilter[] => {
    const name = localize(category.name, lang)
    return name && used.has(category.id) ? [{ id: category.id, slug: category.slug, name }] : []
  })
}

/** Resolves the `?category=` slug; unknown or empty categories fall back to "All" (null). */
export function resolveFilter(slug: string | null, filters: CategoryFilter[]): CategoryFilter | null {
  return filters.find((filter) => filter.slug === slug) ?? null
}

export function filterCards(cards: ProjectCardView[], filter: CategoryFilter | null): ProjectCardView[] {
  return filter ? cards.filter((card) => card.categoryId === filter.id) : cards
}

/** Only absolute http(s) URLs may be linked (the value comes from the database). */
export function safeExternalUrl(value: string | null): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null
  } catch {
    return null
  }
}

/** Short plain-text summary for meta descriptions. */
export function excerpt(text: string | null, max = 160): string | null {
  if (!text) return null
  const flat = text.replace(/\s+/g, ' ').trim()
  if (flat.length <= max) return flat
  return `${flat.slice(0, max - 1).trimEnd()}…`
}

/** Detail view; null when the project has no title in this language. */
export function buildProjectView(
  lang: Lang,
  detail: ProjectDetailData,
  categories: PublicCategory[] | null,
): ProjectView | null {
  const { project, images } = detail
  const title = localize(project.title, lang)
  if (!title) return null
  const category = (categories ?? []).find((item) => item.id === project.category_id)
  const own = images.filter((image) => image.projectId === project.id)
  // Cover first, then the stored order.
  const cover = pickCover(project, own)
  const ordered = cover ? [cover, ...own.filter((image) => image.id !== cover.id)] : own
  return {
    id: project.id,
    title,
    description: paragraphs(localize(project.description, lang)),
    categoryName: category ? localize(category.name, lang) : null,
    clientName: project.client_name?.trim() || null,
    challenge: paragraphs(localize(project.challenge, lang)),
    solution: paragraphs(localize(project.solution, lang)),
    deliverables: localizeList(project.deliverables, lang).filter((item) => item.trim()),
    technologies: (project.technologies ?? []).filter((item) => item.trim()),
    projectUrl: safeExternalUrl(project.project_url),
    images: ordered.map((image, index) =>
      toView(image, lang, ordered.length > 1 ? `${title} (${index + 1}/${ordered.length})` : title),
    ),
  }
}
