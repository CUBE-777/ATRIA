/**
 * Lazy-loaded data layer for the public pages. Imported ONLY through `import()` (see
 * hooks/useRemoteData.ts) so the Supabase client stays out of the main bundle and is downloaded
 * only when Supabase is configured.
 */
import {
  getCategories,
  getImagesForProjects,
  getProjectImages,
  getPublicSettings,
  getPublishedProjectBySlug,
  getPublishedProjects,
  getPublishedServices,
  publicImageUrl,
  type PublicProjectImage,
} from '../lib/api'
import { isSupabaseConfigured } from '../lib/supabase/client'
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
