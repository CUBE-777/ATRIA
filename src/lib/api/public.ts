import { getSupabase, type AtriaSupabase } from '../supabase/client'
import { PUBLIC_MEDIA_BUCKET, type Database, type Json } from '../supabase/database.types'
import { unwrap } from './errors'

type Tables = Database['public']['Tables']
type Views = Database['public']['Views']

export type PublicProject = Views['public_projects']['Row']
export type PublicProjectImage = Views['public_project_images']['Row']
export type PublicService = Tables['services']['Row']
export type PublicCategory = Tables['categories']['Row']

/** Published projects (client_name is null unless the client is publishable). */
export async function getPublishedProjects(client: AtriaSupabase = getSupabase()): Promise<PublicProject[]> {
  return unwrap(
    await client
      .from('public_projects')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('published_at', { ascending: false }),
  )
}

export async function getPublishedProjectBySlug(
  slug: string,
  client: AtriaSupabase = getSupabase(),
): Promise<PublicProject | null> {
  return unwrap(await client.from('public_projects').select('*').eq('slug', slug).maybeSingle())
}

export async function getProjectImages(
  projectId: string,
  client: AtriaSupabase = getSupabase(),
): Promise<PublicProjectImage[]> {
  return unwrap(
    await client
      .from('public_project_images')
      .select('*')
      .eq('project_id', projectId)
      .order('sort_order', { ascending: true }),
  )
}

/**
 * Public images for several published projects in ONE request (used for the Portfolio/Home cards,
 * avoids one request per project). Same `public_project_images` view as `getProjectImages`.
 */
export async function getImagesForProjects(
  projectIds: string[],
  client: AtriaSupabase = getSupabase(),
): Promise<PublicProjectImage[]> {
  if (projectIds.length === 0) return []
  return unwrap(
    await client
      .from('public_project_images')
      .select('*')
      .in('project_id', projectIds)
      .order('sort_order', { ascending: true }),
  )
}

export async function getCategories(client: AtriaSupabase = getSupabase()): Promise<PublicCategory[]> {
  return unwrap(await client.from('categories').select('*').order('sort_order', { ascending: true }))
}

/** Published services only (RLS also enforces this). */
export async function getPublishedServices(client: AtriaSupabase = getSupabase()): Promise<PublicService[]> {
  return unwrap(
    await client.from('services').select('*').eq('is_published', true).order('sort_order', { ascending: true }),
  )
}

/** Public site settings as a key → value map (JSON null = not configured). */
export async function getPublicSettings(client: AtriaSupabase = getSupabase()): Promise<Record<string, Json>> {
  const rows = unwrap(await client.from('site_settings').select('key, value'))
  return Object.fromEntries(rows.map((row) => [row.key, row.value]))
}

/** URL of a file in the PUBLIC bucket (use `public_path` from public_project_images). */
export function publicImageUrl(publicPath: string, client: AtriaSupabase = getSupabase()): string {
  return client.storage.from(PUBLIC_MEDIA_BUCKET).getPublicUrl(publicPath).data.publicUrl
}
