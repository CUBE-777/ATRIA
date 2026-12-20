/**
 * Lazy-loaded data layer for the public pages. Imported ONLY through `import()` (see
 * hooks/useRemoteData.ts) so the Supabase client stays out of the main bundle and is downloaded
 * only when Supabase is configured.
 */
import { getPublicSettings, getPublishedServices } from '../lib/api'
import { isSupabaseConfigured } from '../lib/supabase/client'

/** true = configured; false = not configured; throws SupabaseConfigError for a privileged key. */
export const checkConfigured = (): boolean => isSupabaseConfigured()
export const fetchServices = () => getPublishedServices()
export const fetchSettings = () => getPublicSettings()
