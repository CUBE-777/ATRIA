import { useCallback, useEffect, useState } from 'react'
import type { PublicService } from '../../lib/api'
import type { Json } from '../../lib/supabase/database.types'

/**
 * Loading / ready / error for public Supabase reads.
 * `unconfigured` = no Supabase env (the site must still work with its default content).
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

// Session cache so Home and Services do not fetch the same data twice. Failures are never cached.
const cache = new Map<string, Promise<unknown>>()

function load<T>(key: string, loader: (data: Data) => Promise<T>, force: boolean): Promise<T | null> {
  const hit = cache.get(key)
  if (hit && !force) return hit as Promise<T | null>
  const promise = import('../data')
    .then((data) => (data.checkConfigured() ? loader(data) : null))
    .catch((error: unknown) => {
      cache.delete(key)
      throw error
    })
  cache.set(key, promise)
  return promise
}

export function useRemoteData<T>(
  key: string,
  loader: (data: Data) => Promise<T>,
): { state: RemoteState<T>; retry: () => void } {
  const enabled = envLooksConfigured()
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<RemoteState<T>>(() =>
    enabled ? { status: 'loading' } : { status: 'unconfigured' },
  )

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    load(key, loader, attempt > 0).then(
      (data) => {
        if (cancelled) return
        setState(data === null ? { status: 'unconfigured' } : { status: 'ready', data })
      },
      () => {
        if (!cancelled) setState({ status: 'error' })
      },
    )
    return () => {
      cancelled = true
    }
  }, [enabled, key, loader, attempt])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    setAttempt((value) => value + 1)
  }, [])

  return { state, retry }
}

const servicesLoader = (data: Data) => data.fetchServices()
const settingsLoader = (data: Data) => data.fetchSettings()

export const useServices = () => useRemoteData<PublicService[]>('services', servicesLoader)
export const useSettings = () => useRemoteData<Record<string, Json>>('settings', settingsLoader)
