import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

export type AtriaSupabase = SupabaseClient<Database>

export class SupabaseConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SupabaseConfigError'
  }
}

export interface SupabaseConfig {
  url: string
  anonKey: string
}

interface EnvLike {
  VITE_SUPABASE_URL?: string
  VITE_SUPABASE_ANON_KEY?: string
}

function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value)
    return protocol === 'https:' || protocol === 'http:'
  } catch {
    return false
  }
}

/** Reads the `role` claim of a JWT-style key without verifying it (safety check only). */
function jwtRole(key: string): string | null {
  const parts = key.split('.')
  if (parts.length !== 3) return null
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))) as { role?: unknown }
    return typeof payload.role === 'string' ? payload.role : null
  } catch {
    return null
  }
}

/**
 * Returns the validated public config, or null when not configured (empty or placeholder values).
 * Throws if a privileged (service-role / secret) key is supplied: those must never reach the browser.
 */
export function readSupabaseConfig(
  env: EnvLike = (import.meta as { env?: EnvLike }).env ?? {},
): SupabaseConfig | null {
  const url = env.VITE_SUPABASE_URL?.trim() ?? ''
  const anonKey = env.VITE_SUPABASE_ANON_KEY?.trim() ?? ''
  if (!url || !anonKey || anonKey.startsWith('your-') || !isHttpUrl(url)) return null
  if (anonKey.startsWith('sb_secret_') || jwtRole(anonKey) === 'service_role') {
    throw new SupabaseConfigError(
      'A privileged Supabase key was provided as VITE_SUPABASE_ANON_KEY. Use ONLY the public anon/publishable key in the frontend.',
    )
  }
  return { url, anonKey }
}

export function createAtriaClient(config: SupabaseConfig): AtriaSupabase {
  // detectSessionInUrl is off: the app has no OAuth/magic-link flow, so tokens in the URL are never trusted.
  return createClient<Database>(config.url, config.anonKey, { auth: { detectSessionInUrl: false } })
}

let singleton: AtriaSupabase | null = null

export function isSupabaseConfigured(): boolean {
  return readSupabaseConfig() !== null
}

/** Lazily creates the shared client. Throws SupabaseConfigError when env is missing/placeholder. */
export function getSupabase(): AtriaSupabase {
  if (singleton) return singleton
  const config = readSupabaseConfig()
  if (!config) {
    throw new SupabaseConfigError(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (see .env.example).',
    )
  }
  singleton = createAtriaClient(config)
  return singleton
}
