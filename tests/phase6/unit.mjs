/**
 * Phase 6 unit tests (MOCKED): pure logic only, no browser, no network.
 *  - safeAdminPath (post-login redirect allow-list)
 *  - src/lib/auth/admin.ts outcome mapping, driven by FAKE clients that return/throw real supabase-js error classes
 * Run: ATRIA_TOOLS=/scratch/dir node tests/phase6/unit.mjs   (esbuild must be installed in that dir)
 */
import path from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { makeRunner } from '../phase4/lib.mjs'

const TOOLS = process.env.ATRIA_TOOLS
if (!TOOLS) throw new Error('Set ATRIA_TOOLS')
const root = path.resolve(import.meta.dirname, '../..')
const esbuild = createRequire(path.join(TOOLS, 'x.js'))('esbuild')
async function load(entry, name) {
  const out = path.join(TOOLS, `${name}.mjs`)
  await esbuild.build({ entryPoints: [path.join(root, entry)], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', absWorkingDir: root })
  return import(`${pathToFileURL(out).href}?t=${Date.now()}`)
}
const { safeAdminPath, ADMIN_PATHS } = await load('src/admin/paths.ts', 'p6-paths')
const lib = await load('src/lib/auth/admin.ts', 'p6-auth')
const sdk = await load('node_modules/@supabase/supabase-js/dist/index.mjs', 'p6-sdk').catch(() => null)
const { results, check } = makeRunner()

// ---------- safeAdminPath ----------
const ok = ['/admin', '/admin/', '/admin/portfolio', '/admin/content?x=1', '/admin?tab=1']
for (const value of ok) check(`safeAdminPath keeps ${value}`, safeAdminPath(value) === value)
const bad = [undefined, null, 42, {}, '', '/', '/ar', 'https://evil.test/admin', '//evil.test/admin', '/\\evil.test', '/admin/login', '/admin/login?x=1', 'admin', '/administrator', '/admin\\..\\x', '/admin/ x', 'javascript:alert(1)', '/ADMIN']
for (const value of bad) check(`safeAdminPath rejects ${JSON.stringify(value)}`, safeAdminPath(value) === ADMIN_PATHS.dashboard)

// ---------- auth lib with FAKE clients ----------
// Build real supabase-js error instances so isAuthApiError & co. behave as in production.
const Auth = await import(pathToFileURL(path.join(root, 'node_modules/@supabase/auth-js/dist/main/index.js')).href).catch(() => null)
const E = Auth?.default ?? Auth
const apiError = (message, status, code) => new E.AuthApiError(message, status, code)
const retryable = () => new E.AuthRetryableFetchError('fetch failed', 0)
const missing = () => new E.AuthSessionMissingError()

const signInClient = (result) => ({ auth: { signInWithPassword: async () => (typeof result === 'function' ? result() : result) } })
const so = (client) => lib.signInWithPassword(client, 'a@example.test', 'x')
check('signIn: success with session → ok', (await so(signInClient({ data: { session: { access_token: 't' }, user: {} }, error: null }))) === 'ok')
check('signIn: success without session → server', (await so(signInClient({ data: { session: null, user: null }, error: null }))) === 'server')
check('signIn: invalid_credentials (400) → invalid', (await so(signInClient({ data: {}, error: apiError('x', 400, 'invalid_credentials') }))) === 'invalid')
check('signIn: email_not_confirmed → invalid (no account probing)', (await so(signInClient({ data: {}, error: apiError('x', 400, 'email_not_confirmed') }))) === 'invalid')
check('signIn: user_banned → invalid', (await so(signInClient({ data: {}, error: apiError('x', 400, 'user_banned') }))) === 'invalid')
check('signIn: 429 → rateLimited', (await so(signInClient({ data: {}, error: apiError('x', 429, 'over_request_rate_limit') }))) === 'rateLimited')
check('signIn: 500 → server', (await so(signInClient({ data: {}, error: apiError('x', 500, 'unexpected_failure') }))) === 'server')
check('signIn: retryable fetch error (status 0) → network', (await so(signInClient({ data: {}, error: retryable() }))) === 'network')
check('signIn: retryable error with HTTP status (5xx) → server', (await so(signInClient({ data: {}, error: new E.AuthRetryableFetchError('x', 503) }))) === 'server')
check('signIn: thrown exception → network', (await so(signInClient(() => { throw new Error('boom') }))) === 'network')

const verifyClient = ({ user, rpc }) => ({
  auth: { getUser: async () => (typeof user === 'function' ? user() : user) },
  rpc: async () => (typeof rpc === 'function' ? rpc() : rpc),
})
const okUser = { data: { user: { id: 'u1', email: 'a@example.test' } }, error: null }
const v = (client) => lib.verifyAdmin(client)
let r = await v(verifyClient({ user: okUser, rpc: { data: true, error: null, status: 200 } }))
check('verify: is_admin true → admin with id/email', r.kind === 'admin' && r.userId === 'u1' && r.email === 'a@example.test')
r = await v(verifyClient({ user: okUser, rpc: { data: false, error: null, status: 200 } }))
check('verify: is_admin false → not_admin', r.kind === 'not_admin')
for (const value of [null, undefined, 'true', 1, {}, []]) {
  r = await v(verifyClient({ user: okUser, rpc: { data: value, error: null, status: 200 } }))
  check(`verify: is_admin returning ${JSON.stringify(value)} is NOT admin (only literal true)`, r.kind === 'not_admin')
}
r = await v(verifyClient({ user: { data: { user: null }, error: missing() }, rpc: { data: true, error: null, status: 200 } }))
check('verify: no session → expired (rpc result ignored)', r.kind === 'expired')
r = await v(verifyClient({ user: { data: { user: null }, error: null }, rpc: { data: true, error: null, status: 200 } }))
check('verify: no user object → expired', r.kind === 'expired')
for (const status of [401, 403, 404]) {
  r = await v(verifyClient({ user: { data: { user: null }, error: apiError('x', status, 'bad_jwt') }, rpc: { data: true, error: null, status: 200 } }))
  check(`verify: Auth API ${status} → expired`, r.kind === 'expired')
}
r = await v(verifyClient({ user: { data: { user: null }, error: apiError('x', 500, 'unexpected_failure') }, rpc: { data: true, error: null, status: 200 } }))
check('verify: Auth API 500 → error (access NOT granted)', r.kind === 'error')
r = await v(verifyClient({ user: { data: { user: null }, error: retryable() }, rpc: { data: true, error: null, status: 200 } }))
check('verify: network error on getUser → error (access NOT granted)', r.kind === 'error')
r = await v(verifyClient({ user: okUser, rpc: { data: null, error: { code: 'PGRST301', message: 'JWT expired' }, status: 401 } }))
check('verify: rpc 401/PGRST301 → expired', r.kind === 'expired')
r = await v(verifyClient({ user: okUser, rpc: { data: null, error: { code: 'XX000', message: 'boom' }, status: 500 } }))
check('verify: rpc 500 → error (access NOT granted)', r.kind === 'error')
r = await v(verifyClient({ user: okUser, rpc: () => { throw new Error('network down') } }))
check('verify: rpc throws → error (access NOT granted)', r.kind === 'error')
r = await v(verifyClient({ user: () => { throw new Error('boom') }, rpc: { data: true, error: null, status: 200 } }))
check('verify: getUser throws → error', r.kind === 'error')

// signOut helpers
const calls = []
await lib.signOutEverywhere({ auth: { signOut: async (opts) => { calls.push(opts ?? 'default'); return { error: null } } } })
check('signOutEverywhere: one default (global) sign-out when it succeeds', calls.length === 1 && calls[0] === 'default')
calls.length = 0
await lib.signOutEverywhere({ auth: { signOut: async (opts) => { calls.push(opts ?? 'default'); if (!opts) return { error: retryable() }; return { error: null } } } })
check('signOutEverywhere: falls back to local scope when the global call fails', calls.length === 2 && calls[1].scope === 'local')
calls.length = 0
await lib.signOutEverywhere({ auth: { signOut: async (opts) => { calls.push(opts ?? 'default'); if (!opts) throw new Error('offline'); return { error: null } } } })
check('signOutEverywhere: falls back to local scope when the global call throws', calls.length === 2 && calls[1].scope === 'local')
calls.length = 0
await lib.signOutLocally({ auth: { signOut: async (opts) => { calls.push(opts); return { error: null } } } })
check('signOutLocally: uses local scope', calls.length === 1 && calls[0].scope === 'local')
void sdk

console.log(`Phase 6 unit (mocked fake clients): ${results.pass}/${results.pass + results.fail} passed`)
for (const f of results.failures) console.log(`FAIL ${f}`)
process.exit(results.fail ? 1 : 0)
