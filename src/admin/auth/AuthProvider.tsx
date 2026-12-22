import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  signInWithPassword,
  signOutEverywhere,
  signOutLocally,
  verifyAdmin,
  type AdminCheck,
} from '../../lib/auth/admin'
import { getSupabase, type AtriaSupabase } from '../../lib/supabase/client'
import {
  AdminAuthContext,
  type AdminAuthState,
  type AdminAuthValue,
  type AuthNotice,
} from './AuthContext'

function tryGetClient(): AtriaSupabase | null {
  try {
    return getSupabase()
  } catch {
    return null // not configured, or a privileged key was supplied
  }
}

interface Verification {
  token: string
  check: AdminCheck
}

/**
 * Session + authorization state for the admin area.
 *
 * - The session is restored from supabase-js storage and refreshed automatically.
 * - Access is granted ONLY when the Auth server confirms the user AND `is_admin()` returns true.
 *   The verification is tied to the access token it was made for, so a different or refreshed token
 *   is re-verified and nothing is ever granted from stale state.
 * - A non-admin or expired session is cleared from this browser and explained on the login page.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useMemo(() => tryGetClient(), [])
  // undefined = still restoring; null = no session
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [verification, setVerification] = useState<Verification | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [notice, setNotice] = useState<AuthNotice | null>(null)
  const statusRef = useRef<AdminAuthState['status']>('loading')
  const manualSignOut = useRef(false)

  // Restore the stored session and follow auth events (sign-in, refresh, sign-out, refresh failure).
  useEffect(() => {
    if (!client) return
    let active = true
    client.auth
      .getSession()
      .then(({ data }) => {
        if (active) setSession(data.session)
      })
      .catch(() => {
        if (active) setSession(null)
      })
    const { data } = client.auth.onAuthStateChange((event, next) => {
      if (!active) return
      if (event === 'SIGNED_OUT') {
        // Signed out without the user asking for it while inside the admin area = expired/revoked.
        if (!manualSignOut.current && statusRef.current === 'admin') setNotice('expired')
        setSession(null)
        return
      }
      setSession(next)
    })
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [client])

  const token = session?.access_token

  // Verify (Auth server + is_admin()) whenever the access token changes or a retry is requested.
  useEffect(() => {
    if (!client || !token) return
    let active = true
    void verifyAdmin(client).then((check) => {
      if (!active) return
      setVerification({ token, check })
      if (check.kind === 'not_admin') {
        setNotice('forbidden')
        void signOutLocally(client)
      } else if (check.kind === 'expired') {
        setNotice('expired')
        void signOutLocally(client)
      }
    })
    return () => {
      active = false
    }
  }, [client, token, attempt])

  // Coming back to the tab re-checks the session and admin right (a session may have been revoked or the
  // admin row removed while the tab was in the background). The current state is kept while it re-checks.
  useEffect(() => {
    if (!client) return
    const onVisible = () => {
      if (document.visibilityState === 'visible' && statusRef.current === 'admin') setAttempt((value) => value + 1)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [client])

  const state = useMemo<AdminAuthState>(() => {
    if (!client) return { status: 'unconfigured' }
    if (session === undefined) return { status: 'loading' }
    if (!session) return { status: 'signed_out' }
    if (!verification || verification.token !== session.access_token) return { status: 'loading' }
    switch (verification.check.kind) {
      case 'admin':
        return { status: 'admin', userId: verification.check.userId, email: verification.check.email }
      case 'error':
        return { status: 'verify_error' }
      default:
        return { status: 'signed_out' } // not_admin / expired: the session is being cleared
    }
  }, [client, session, verification])

  useEffect(() => {
    statusRef.current = state.status
  }, [state.status])

  const signIn = useCallback<AdminAuthValue['signIn']>(
    async (email, password) => {
      if (!client) return 'server'
      setNotice(null)
      return signInWithPassword(client, email, password)
    },
    [client],
  )

  const signOut = useCallback(async () => {
    if (!client) return
    manualSignOut.current = true
    try {
      await signOutEverywhere(client)
    } finally {
      manualSignOut.current = false
    }
    setSession(null)
    setVerification(null)
    setNotice('signedOut')
  }, [client])

  const retry = useCallback(() => {
    setVerification(null)
    setAttempt((value) => value + 1)
  }, [])

  const value = useMemo<AdminAuthValue>(
    () => ({ state, notice, signIn, signOut, retry }),
    [state, notice, signIn, signOut, retry],
  )
  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}
