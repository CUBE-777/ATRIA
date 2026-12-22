// Phase 6: admin authorization against a REAL PostgREST + PostgreSQL (migrated with the Phase 2 migrations
// and the Supabase STUB). Run by run_api.sh. This is NOT a test of a real Supabase project:
//  - the database side (is_admin(), RLS on admin_users/projects/inquiries, JWT verification by PostgREST) is real;
//  - the Auth (GoTrue) side is a tiny local stand-in that answers GET /auth/v1/user from the signed JWT.
import { createClient } from '@supabase/supabase-js'
import { createHmac } from 'node:crypto'
import type { Database } from '../../../src/lib/supabase/database.types.ts'
import { verifyAdmin } from '../../../src/lib/auth/admin.ts'

const secret = process.env.JWT_SECRET!
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
const sign = (payload: object, key: string) => {
  const h = b64({ alg: 'HS256', typ: 'JWT' }), p = b64(payload)
  return `${h}.${p}.${createHmac('sha256', key).update(`${h}.${p}`).digest('base64url')}`
}
const now = Math.floor(Date.now() / 1000)
const ADMIN = '00000000-0000-4000-8000-0000000000a1'
const OTHER = '00000000-0000-4000-8000-0000000000b2'
const tokenFor = (sub: string, exp = now + 3600, key = secret) => sign({ role: 'authenticated', sub, exp, aud: 'authenticated' }, key)

/** Local stand-in for GoTrue GET /auth/v1/user: valid only if PostgREST would also accept the JWT. */
function userFromJwt(bearer: string): { id: string; email: string } | null {
  const [h, p, sig] = bearer.split('.')
  if (!h || !p || !sig) return null
  const expected = createHmac('sha256', secret).update(`${h}.${p}`).digest('base64url')
  if (expected !== sig) return null
  const payload = JSON.parse(Buffer.from(p, 'base64url').toString())
  if (!payload.sub || payload.exp < now) return null
  return { id: payload.sub, email: `${payload.sub.slice(-2)}@example.test` }
}
const fetcher: typeof fetch = async (input, init) => {
  const url = String(input)
  const auth = new Headers(init?.headers).get('authorization')?.replace(/^Bearer /, '') ?? ''
  if (url.includes('/auth/v1/user')) {
    const user = userFromJwt(auth)
    if (!user) return new Response(JSON.stringify({ code: 401, error_code: 'bad_jwt', msg: 'invalid JWT' }), { status: 401, headers: { 'content-type': 'application/json' } })
    return new Response(JSON.stringify({ ...user, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' }), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  if (url.includes('/auth/v1/token')) return new Response(JSON.stringify({ code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' }), { status: 400, headers: { 'content-type': 'application/json' } })
  return fetch(url.replace('/rest/v1', ''), init) // PostgREST serves at the root locally
}
const mk = (key: string) => createClient<Database>('http://localhost:3111', key, { global: { fetch: fetcher }, auth: { persistSession: false, autoRefreshToken: false } })
async function withSession(token: string) {
  const client = mk(sign({ role: 'anon', exp: now + 3600 }, secret))
  const { error } = await client.auth.setSession({ access_token: token, refresh_token: 'x' })
  return { client, error }
}

const results: [string, boolean, string?][] = []
const check = (n: string, ok: boolean, info?: string) => results.push([n, ok, ok ? undefined : info])

// --- verifyAdmin through the real is_admin() RPC ---
{
  const { client } = await withSession(tokenFor(ADMIN))
  const r = await verifyAdmin(client)
  check('verifyAdmin: admin JWT → admin (is_admin() true in the real DB)', r.kind === 'admin' && r.userId === ADMIN, JSON.stringify(r))
}
{
  const { client } = await withSession(tokenFor(OTHER))
  const r = await verifyAdmin(client)
  check('verifyAdmin: authenticated NON-admin JWT → not_admin (is_admin() false)', r.kind === 'not_admin', JSON.stringify(r))
  const projects = await client.from('projects').select('id')
  check('non-admin: RLS returns 0 rows from projects (drafts invisible)', !projects.error && projects.data?.length === 0, JSON.stringify(projects))
  const inquiries = await client.from('inquiries').select('id')
  check('non-admin: cannot read inquiries (0 rows or 42501)', inquiries.error?.code === '42501' || (!inquiries.error && inquiries.data?.length === 0), JSON.stringify(inquiries))
  const own = await client.from('admin_users').select('user_id')
  check('non-admin: sees 0 rows of admin_users', !own.error && own.data?.length === 0, JSON.stringify(own))
  const ins = await client.from('admin_users').insert({ user_id: OTHER })
  check('non-admin: cannot make themselves admin (insert → 42501)', ins.error?.code === '42501', JSON.stringify(ins.error))
  const after = await verifyAdmin(client)
  check('non-admin: still not admin after the attempted self-promotion', after.kind === 'not_admin')
}
{
  const { client } = await withSession(tokenFor(ADMIN))
  const rows = await client.from('admin_users').select('user_id')
  check('admin: sees exactly their own admin_users row', !rows.error && rows.data?.length === 1 && rows.data[0].user_id === ADMIN, JSON.stringify(rows))
  const projects = await client.from('projects').select('id')
  check('admin: sees all projects (draft + published) through RLS', !projects.error && (projects.data?.length ?? 0) >= 2, JSON.stringify(projects))
  const ins = await client.from('admin_users').insert({ user_id: OTHER })
  check('admin: cannot add another admin via the API (42501)', ins.error?.code === '42501', JSON.stringify(ins.error))
  const del = await client.from('admin_users').delete().eq('user_id', ADMIN)
  check('admin: cannot delete the admin row via the API (42501)', del.error?.code === '42501', JSON.stringify(del.error))
}
{
  const anon = mk(sign({ role: 'anon', exp: now + 3600 }, secret))
  const rpc = await anon.rpc('is_admin')
  check('anon: is_admin() = false', !rpc.error && rpc.data === false, JSON.stringify(rpc))
  const rows = await anon.from('admin_users').select('user_id')
  check('anon: admin_users not readable (42501)', rows.error?.code === '42501', JSON.stringify(rows.error))
  const r = await verifyAdmin(anon) // no session at all
  check('verifyAdmin: no session → expired (never admin)', r.kind === 'expired', JSON.stringify(r))
}

// --- bad tokens: the DATABASE rejects them, independent of the UI ---
const rpcWith = (token: string) => fetch('http://localhost:3111/rpc/is_admin', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: '{}' })
{
  const expired = await rpcWith(tokenFor(ADMIN, now - 60))
  const body = await expired.json()
  check('PostgREST rejects an EXPIRED admin JWT (401, PGRST301) — a stale client cannot act as admin', expired.status === 401 && body.code === 'PGRST301', `${expired.status} ${JSON.stringify(body)}`)
  const forged = await rpcWith(tokenFor(ADMIN, now + 3600, 'not-the-real-secret-not-the-real-secret'))
  check('PostgREST rejects a JWT signed with the WRONG secret (401)', forged.status === 401, String(forged.status))
  const noneAlg = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ role: 'authenticated', sub: ADMIN, exp: now + 3600 })}.`
  const none = await rpcWith(noneAlg)
  check('PostgREST rejects an unsigned (alg=none) admin JWT (401)', none.status === 401, String(none.status))
  const spoofRole = await rpcWith(sign({ role: 'service_role', sub: ADMIN, exp: now + 3600 }, 'wrong-secret-wrong-secret-wrong-secret'))
  check('PostgREST rejects a forged service_role JWT (401)', spoofRole.status === 401, String(spoofRole.status))
}
{
  // client-side view of an expired/forged session
  const forgedTok = tokenFor(ADMIN, now + 3600, 'not-the-real-secret-not-the-real-secret')
  const { client } = await withSession(forgedTok)
  const r = await verifyAdmin(client)
  check('verifyAdmin: forged JWT → expired (Auth stand-in 401), never admin', r.kind === 'expired', JSON.stringify(r))
  const { client: c2, error } = await withSession(tokenFor(ADMIN, now - 60))
  const r2 = await verifyAdmin(c2)
  check('verifyAdmin: expired JWT (refresh rejected) → never admin', !!error && r2.kind === 'expired', JSON.stringify({ error: error?.message, r2 }))
}

let failed = 0
for (const [name, ok, info] of results) { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  -> ${info}`}`); if (!ok) failed++ }
console.log(`\nadmin_auth: ${results.length - failed}/${results.length} passed`)
process.exit(failed ? 1 : 0)
