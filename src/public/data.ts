/**
 * Lazy-loaded data layer for the public pages. Imported ONLY through `import()` (see
 * hooks/useRemoteData.ts) so the Supabase client stays out of the main bundle and is downloaded
 * only when Supabase is configured.
 */
import {
  ApiError,
  getCategories,
  getImagesForProjects,
  getProjectImages,
  getPublicSettings,
  getPublishedProjectBySlug,
  getPublishedProjects,
  getPublishedServices,
  publicImageUrl,
  submitInquiry,
  type PublicProjectImage,
} from '../lib/api'
import { isSupabaseConfigured, SupabaseConfigError } from '../lib/supabase/client'
import type { Lang } from '../i18n/config'
import type { SubmitResult } from './contact'
import type { PortfolioData, ProjectDetailData, ProjectImage } from './portfolio'

/** true = configured; false = not configured; throws SupabaseConfigError for a privileged key. */
export const checkConfigured = (): boolean => isSupabaseConfigured()
export const fetchServices = () => getPublishedServices()
export const fetchSettings = () => getPublicSettings()
export const fetchCategories = () => getCategories()

/** Resolves a public view row to a displayable image. Only `public_path` is ever used. */
function toImage(row: PublicProjectImage): ProjectImage {
  return {
    id: row.id,
    projectId: row.project_id,
    url: publicImageUrl(row.public_path),
    alt: row.alt,
    width: row.width,
    height: row.height,
  }
}

/** Published projects plus the public images needed for their cards (2 requests in total). */
export async function fetchPortfolio(): Promise<PortfolioData> {
  const projects = await getPublishedProjects()
  const images = await getImagesForProjects(projects.map((project) => project.id))
  return { projects, images: images.map(toImage) }
}

/** One published project by slug with its gallery, or null when no published project has that slug. */
export async function fetchProjectDetail(slug: string): Promise<ProjectDetailData | null> {
  const project = await getPublishedProjectBySlug(slug)
  if (!project) return null
  const images = await getProjectImages(project.id)
  return { project, images: images.map(toImage) }
}

export interface InquiryPayload {
  name: string
  email: string
  phone: string
  serviceKey: string
  message: string
  lang: Lang
}

/**
 * Stores a contact inquiry through the existing `submitInquiry` (insert-only, no `.select()`).
 * Never throws: the outcome is classified so the form can show a specific, translated message.
 *   - 'unavailable': Supabase not configured (or a privileged key was supplied)
 *   - 'rateLimited': the database flood guard fired (P0001)
 *   - 'invalid': a database constraint rejected the data (23514)
 *   - 'network': the request never reached the server (no PostgREST code)
 *   - 'server': any other API error
 */
export async function sendInquiry(payload: InquiryPayload): Promise<SubmitResult> {
  try {
    if (!isSupabaseConfigured()) return { ok: false, reason: 'unavailable' }
    await submitInquiry({
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      serviceKey: payload.serviceKey,
      message: payload.message,
      lang: payload.lang,
    })
    return { ok: true }
  } catch (error) {
    if (error instanceof SupabaseConfigError) return { ok: false, reason: 'unavailable' }
    if (error instanceof ApiError) {
      if (error.isRateLimited) return { ok: false, reason: 'rateLimited' }
      if (error.isValidation) return { ok: false, reason: 'invalid' }
      if (!error.code) return { ok: false, reason: 'network' }
      return { ok: false, reason: 'server' }
    }
    return { ok: false, reason: 'network' }
  }
}
