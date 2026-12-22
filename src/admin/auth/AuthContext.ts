import { createContext, useContext } from 'react'
import type { SignInOutcome } from '../../lib/auth/admin'

export type AdminAuthState =
  | { status: 'loading' }
  /** No Supabase env (or a privileged key was supplied): administration is unavailable. */
  | { status: 'unconfigured' }
  | { status: 'signed_out' }
  | { status: 'admin'; userId: string; email: string | null }
  /** Access could not be verified (network/server). Access is NOT granted. */
  | { status: 'verify_error' }

/** Why the visitor is on the login page (shown once, cleared by the next sign-in attempt). */
export type AuthNotice = 'forbidden' | 'expired' | 'signedOut'

export interface AdminAuthValue {
  state: AdminAuthState
  notice: AuthNotice | null
  signIn: (email: string, password: string) => Promise<SignInOutcome>
  signOut: () => Promise<void>
  /** Re-runs the access check after `verify_error`. */
  retry: () => void
}

export const AdminAuthContext = createContext<AdminAuthValue | null>(null)

export function useAdminAuth(): AdminAuthValue {
  const value = useContext(AdminAuthContext)
  if (!value) throw new Error('useAdminAuth must be used inside <AuthProvider>')
  return value
}
