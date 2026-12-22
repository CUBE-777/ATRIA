import {
  isAuthApiError,
  isAuthRetryableFetchError,
  isAuthSessionMissingError,
} from '@supabase/supabase-js'
import type { AtriaSupabase } from '../supabase/client'

/**
 * Admin authentication helpers (Phase 6). Every function takes the client as a parameter so tests can
 * inject a client pointed at a mock or at a real project. Nothing here uses a privileged key: the
 * browser only ever holds the public anon key plus the signed-in user's own JWT.
 *
 * SECURITY MODEL: these helpers only decide what the UI shows. The real enforcement is the database:
 * `is_admin()` + RLS policies (Phase 2). A forged client-side "admin" state cannot read or write data.
 */

export type SignInOutcome = 'ok' | 'invalid' | 'rateLimited' | 'network' | 'server'

export type AdminCheck =
  | { kind: 'admin'; userId: string; email: string | null }
  | { kind: 'not_admin' }
  /** The session is no longer valid (expired/revoked/user deleted). */
  | { kind: 'expired' }
  /** The check itself could not be completed (network/server). Access is NOT granted. */
  | { kind: 'error' }

/** Email + password sign-in. Never reveals whether the email exists (one `invalid` outcome). */
export async function signInWithPassword(
  client: AtriaSupabase,
  email: string,
  password: string,
): Promise<SignInOutcome> {
  try {
    const { data, error } = await client.auth.signInWithPassword({ email, password })
    if (!error) return data.session ? 'ok' : 'server'
    if (isAuthRetryableFetchError(error)) return error.status === 0 ? 'network' : 'server'
    if (isAuthApiError(error)) {
      if (error.status === 429 || error.code === 'over_request_rate_limit') return 'rateLimited'
      if (error.status >= 500) return 'server'
      return 'invalid' // invalid_credentials, email_not_confirmed, user_banned … all look the same
    }
    return 'server'
  } catch {
    return 'network'
  }
}

/**
 * Confirms with the Auth server that the session is real (getUser, not just a locally decoded token)
 * and asks the database whether the user is an administrator (`is_admin()` RPC → admin_users).
 */
export async function verifyAdmin(client: AtriaSupabase): Promise<AdminCheck> {
  try {
    const { data: userData, error: userError } = await client.auth.getUser()
    if (userError) {
      if (isAuthSessionMissingError(userError)) return { kind: 'expired' }
      if (isAuthRetryableFetchError(userError)) return { kind: 'error' }
      if (isAuthApiError(userError) && userError.status >= 400 && userError.status < 500) {
        return { kind: 'expired' }
      }
      return { kind: 'error' }
    }
    const user = userData.user
    if (!user) return { kind: 'expired' }

    const { data, error, status } = await client.rpc('is_admin')
    if (error) {
      if (status === 401 || error.code === 'PGRST301' || error.code === 'PGRST303') return { kind: 'expired' }
      return { kind: 'error' }
    }
    // Only a literal `true` grants access (null/undefined/anything else = denied).
    return data === true ? { kind: 'admin', userId: user.id, email: user.email ?? null } : { kind: 'not_admin' }
  } catch {
    return { kind: 'error' }
  }
}

/** Revokes the session on the server (all devices); if that fails, still clears this browser. */
export async function signOutEverywhere(client: AtriaSupabase): Promise<void> {
  try {
    const { error } = await client.auth.signOut()
    if (!error) return
  } catch {
    // fall through to the local sign-out
  }
  await client.auth.signOut({ scope: 'local' }).catch(() => undefined)
}

/** Clears this browser's session only (no network call needed to be safe). */
export async function signOutLocally(client: AtriaSupabase): Promise<void> {
  await client.auth.signOut({ scope: 'local' }).catch(() => undefined)
}
