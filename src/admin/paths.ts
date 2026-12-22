export const ADMIN_BASE = '/admin'
export const ADMIN_PATHS = {
  dashboard: ADMIN_BASE,
  login: `${ADMIN_BASE}/login`,
  portfolio: `${ADMIN_BASE}/portfolio`,
  content: `${ADMIN_BASE}/content`,
} as const

/**
 * Accepts only in-app admin paths as a post-login destination (no external URLs, no protocol-relative
 * `//host`, never the login page itself). Anything else falls back to the dashboard.
 */
export function safeAdminPath(value: unknown): string {
  if (typeof value !== 'string') return ADMIN_PATHS.dashboard
  const ok =
    (value === ADMIN_BASE || value.startsWith(`${ADMIN_BASE}/`) || value.startsWith(`${ADMIN_BASE}?`)) &&
    !value.startsWith('//') &&
    !/[\\\s]/.test(value) &&
    !value.startsWith(ADMIN_PATHS.login)
  return ok ? value : ADMIN_PATHS.dashboard
}
