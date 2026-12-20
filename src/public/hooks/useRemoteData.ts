import { useCallback, useEffect, useMemo, useState } from 'react'
import type { PublicCategory, PublicService } from '../../lib/api'
import type { Json } from '../../lib/supabase/database.types'
import type { PortfolioData, ProjectDetailData } from '../portfolio'

/**
 * Loading / ready / error for public Supabase reads.
 * `unconfigured` = no Supabase env (the site must still work with its default content).
 * `ready` with `data === null` is a legitimate answer (for example an unknown project slug) and is
 * NOT the same as `unconfigured`.
 */
export type RemoteState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error' }
  | { status: 'unconfigured' }

type Data = typeof import('../data')

interface EnvLike {
  VITE_SUPABASE_URL?: string
  VITE_SUPABASE_ANON_KEY?: string
}

/** Cheap synchronous hint so unconfigured builds never download the Supabase chunk. */
function envLooksConfigured(): boolean {
  const env = (import.meta as { env?: EnvLike }).env ?? {}
  const url = env.VITE_SUPABASE_URL?.trim() ?? ''
  const key = env.VITE_SUPABASE_ANON_KEY?.trim() ?? ''
  return Boolean(url) && Boolean(key) && !key.startsWith('your-')
}

type Loaded<T> = { configured: false } | { configured: true; data: T }

// Session cache so Home, Portfolio and Services do not fetch the same data twice.
// Failures and "not found" answers are never cached.
const cache = new Map<string, Promise<unknown>>()

function load<T>(key: string, loader: (data: Data) => Promise<T>, force: boolean): Promise<Loaded<T>> {
  const hit = cache.get(key)
  if (hit && !force) return hit as Promise<Loaded<T>>
  const promise: Promise<Loaded<T>> = import('../data')
    .then(async (data): Promise<Loaded<T>> => {
      if (!data.checkConfigured()) return { configured: false }
      const result = await loader(data)
      if (result === null) cache.delete(key)
      return { configured: true, data: result }
    })
    .catch((error: unknown) => {
      cache.delete(key)
      throw error
    })
  cache.set(key, promise)
  return promise
}

/**
 * `key` identifies the request: when it changes (for example another project slug) the state goes
 * back to `loading` instead of showing the previous result. `loader` must be stable per key.
 */
export function useRemoteData<T>(
  key: string,
  loader: (data: Data) => Promise<T>,
): { state: RemoteState<T>; retry: () => void } {
  const enabled = envLooksConfigured()
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ key: string; state: RemoteState<T> } | null>(null)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    load(key, loader, attempt > 0).then(
      (loaded) => {
        if (cancelled) return
        setResult({
          key,
          state: loaded.configured ? { status: 'ready', data: loaded.data } : { status: 'unconfigured' },
        })
      },
      () => {
        if (!cancelled) setResult({ key, state: { status: 'error' } })
      },
    )
    return () => {
      cancelled = true
    }
  }, [enabled, key, loader, attempt])

  const retry = useCallback(() => {
    setResult(null)
    setAttempt((value) => value + 1)
  }, [])

  let state: RemoteState<T>
  if (!enabled) state = { status: 'unconfigured' }
  else if (result && result.key === key) state = result.state
  else state = { status: 'loading' }

  return { state, retry }
}

const servicesLoader = (data: Data) => data.fetchServices()
const settingsLoader = (data: Data) => data.fetchSettings()
const portfolioLoader = (data: Data) => data.fetchPortfolio()
const categoriesLoader = (data: Data) => data.fetchCategories()

export const useServices = () => useRemoteData<PublicService[]>('services', servicesLoader)
export const useSettings = () => useRemoteData<Record<string, Json>>('settings', settingsLoader)
export const usePortfolio = () => useRemoteData<PortfolioData>('portfolio', portfolioLoader)
export const useCategories = () => useRemoteData<PublicCategory[]>('categories', categoriesLoader)

export function useProjectDetail(slug: string) {
  const loader = useMemo(() => (data: Data) => data.fetchProjectDetail(slug), [slug])
  return useRemoteData<ProjectDetailData | null>(`project:${slug}`, loader)
}
