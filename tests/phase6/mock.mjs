/**
 * Network-level MOCK of Supabase Auth (GoTrue) + the `is_admin` RPC for the Phase 6 tests.
 * Nothing here talks to a real Supabase project. Users, passwords and tokens are synthetic
 * (example.test). Response shapes are written from the documented GoTrue/PostgREST behaviour, NOT
 * captured from a real server.
 */
export const MOCK_ORIGIN = 'https://mock.supabase.test'
export const MOCK_ANON_KEY = 'mock-anon-key'
export const ADMIN_EMAIL = 'admin@example.test'
export const ADMIN_PASSWORD = 'Admin-Pass-123!'
export const USER_EMAIL = 'visitor@example.test'
export const USER_PASSWORD = 'User-Pass-123!'

const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
const fakeJwt = (payload) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}.${Buffer.from('mock-signature').toString('base64url')}`

export function newAuthMock() {
  const mock = {
    users: {
      [ADMIN_EMAIL]: { id: '00000000-0000-4000-8000-0000000000a1', email: ADMIN_EMAIL, password: ADMIN_PASSWORD, isAdmin: true },
      [USER_EMAIL]: { id: '00000000-0000-4000-8000-0000000000b2', email: USER_EMAIL, password: USER_PASSWORD, isAdmin: false },
    },
    accessTtl: 3600, // seconds; < 90 makes supabase-js treat the token as "expiring" and refresh it
    tokens: new Map(), // access token -> { userId, expMs, revoked }
    refresh: new Map(), // refresh token -> { userId, revoked }
    // behaviour switches (each test flips what it needs)
    loginMode: 'ok', // ok | rate | server | abort
    userMode: 'ok', // ok | abort | server
    rpcMode: 'ok', // ok | server | abort
    logoutMode: 'ok', // ok | abort
    refreshMode: 'ok', // ok | abort
    delayMs: 0,
    requests: [], // every request that reached the mock origin
    counter: 0,
  }
  mock.revokeAll = () => {
    for (const token of mock.tokens.values()) token.revoked = true
    for (const token of mock.refresh.values()) token.revoked = true
  }
  return mock
}

const userObject = (user) => ({
  id: user.id, aud: 'authenticated', role: 'authenticated', email: user.email,
  email_confirmed_at: '2026-01-01T00:00:00Z', phone: '',
  app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: {}, identities: [],
  created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-01T00:00:00Z',
})

function issueSession(mock, user) {
  const nowS = Math.floor(Date.now() / 1000)
  const n = ++mock.counter
  const access = fakeJwt({ sub: user.id, role: 'authenticated', aud: 'authenticated', exp: nowS + mock.accessTtl, n })
  const refresh = `mock-refresh-${n}`
  mock.tokens.set(access, { userId: user.id, expMs: (nowS + mock.accessTtl) * 1000, revoked: false })
  mock.refresh.set(refresh, { userId: user.id, revoked: false })
  return { access_token: access, token_type: 'bearer', expires_in: mock.accessTtl, expires_at: nowS + mock.accessTtl, refresh_token: refresh, user: userObject(user) }
}

const byId = (mock, id) => Object.values(mock.users).find((u) => u.id === id)

export async function installAuthMock(context, mock) {
  await context.route(`${MOCK_ORIGIN}/**`, async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': request.headers()['access-control-request-headers'] ?? '*',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-expose-headers': '*',
    }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    const headers = request.headers()
    let body = null
    try { body = request.postDataJSON() } catch { body = null }
    mock.requests.push({ method: request.method(), path: url.pathname, search: url.search, headers, body })
    if (mock.delayMs) await new Promise((resolve) => setTimeout(resolve, mock.delayMs))
    const json = (status, payload) => route.fulfill({ status, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(payload) })
    const bearer = (headers['authorization'] ?? '').replace(/^Bearer /, '')

    // ---- Auth ----
    if (url.pathname === '/auth/v1/token' && request.method() === 'POST') {
      const grant = url.searchParams.get('grant_type')
      if (grant === 'password') {
        if (mock.loginMode === 'abort') return route.abort('failed')
        if (mock.loginMode === 'rate') return json(429, { code: 429, error_code: 'over_request_rate_limit', msg: 'Request rate limit reached' })
        if (mock.loginMode === 'server') return json(500, { code: 500, error_code: 'unexpected_failure', msg: 'boom' })
        const user = mock.users[String(body?.email ?? '').toLowerCase()]
        if (!user || user.password !== body?.password) return json(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' })
        return json(200, issueSession(mock, user))
      }
      if (grant === 'refresh_token') {
        if (mock.refreshMode === 'abort') return route.abort('failed')
        const entry = mock.refresh.get(body?.refresh_token)
        if (!entry || entry.revoked) return json(400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' })
        entry.revoked = true // rotation
        const user = byId(mock, entry.userId)
        return json(200, issueSession(mock, user))
      }
      return json(400, { code: 400, error_code: 'validation_failed', msg: 'unsupported grant' })
    }
    if (url.pathname === '/auth/v1/user' && request.method() === 'GET') {
      if (mock.userMode === 'abort') return route.abort('failed')
      if (mock.userMode === 'server') return json(500, { code: 500, error_code: 'unexpected_failure', msg: 'boom' })
      const token = mock.tokens.get(bearer)
      if (!token) return json(401, { code: 401, error_code: 'bad_jwt', msg: 'invalid JWT: unable to parse or verify signature' })
      if (token.revoked) return json(403, { code: 403, error_code: 'session_not_found', msg: 'Session from session_id claim in JWT does not exist' })
      if (token.expMs < Date.now()) return json(401, { code: 401, error_code: 'bad_jwt', msg: 'invalid JWT: token is expired' })
      return json(200, userObject(byId(mock, token.userId)))
    }
    if (url.pathname === '/auth/v1/logout' && request.method() === 'POST') {
      if (mock.logoutMode === 'abort') return route.abort('failed')
      const token = mock.tokens.get(bearer)
      if (token) mock.revokeAll()
      return route.fulfill({ status: 204, headers: cors, body: '' })
    }

    // ---- PostgREST ----
    if (url.pathname === '/rest/v1/rpc/is_admin' && request.method() === 'POST') {
      if (mock.rpcMode === 'abort') return route.abort('failed')
      if (mock.rpcMode === 'server') return json(500, { code: 'XX000', message: 'boom', details: null, hint: null })
      if (bearer === MOCK_ANON_KEY) return json(200, false) // anon: is_admin() is false
      const token = mock.tokens.get(bearer)
      if (!token || token.revoked || token.expMs < Date.now()) return json(401, { code: 'PGRST301', message: 'JWT expired', details: null, hint: null })
      return json(200, byId(mock, token.userId).isAdmin === true)
    }
    const table = url.pathname.replace('/rest/v1/', '')
    if (['site_settings', 'services', 'categories', 'public_projects', 'public_project_images'].includes(table)) return json(200, [])
    return json(404, { code: 'PGRST205', message: `unexpected path ${url.pathname}` })
  })
}
