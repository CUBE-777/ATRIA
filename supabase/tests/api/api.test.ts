import { createClient } from '@supabase/supabase-js'
import { createHmac } from 'node:crypto'
import type { Database } from '../../../src/lib/supabase/database.types.ts'
import { readSupabaseConfig, SupabaseConfigError } from '../../../src/lib/supabase/client.ts'
import * as api from '../../../src/lib/api/index.ts'

const secret = process.env.JWT_SECRET!
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url')
const jwt = (payload: object, key = secret) => {
  const h = b64({ alg: 'HS256', typ: 'JWT' }), p = b64(payload)
  return `${h}.${p}.${createHmac('sha256', key).update(`${h}.${p}`).digest('base64url')}`
}
const exp = Math.floor(Date.now() / 1000) + 3600
const ADMIN = '00000000-0000-4000-8000-0000000000a1'
// PostgREST serves at root; supabase-js appends /rest/v1 → strip it for this local harness only.
const rewrite: typeof fetch = (input, init) => fetch(String(input).replace('/rest/v1', ''), init)
const mk = (key: string) => createClient<Database>('http://localhost:3111', key, { global: { fetch: rewrite }, auth: { persistSession: false, autoRefreshToken: false } })
const anon = mk(jwt({ role: 'anon', exp }))
const admin = mk(jwt({ role: 'authenticated', sub: ADMIN, exp }))
const other = mk(jwt({ role: 'authenticated', sub: '00000000-0000-4000-8000-0000000000b2', exp }))

const results: [string, boolean, string?][] = []
const check = (n: string, ok: boolean, info?: string) => results.push([n, ok, ok ? undefined : info])
const code = async (p: Promise<unknown>) => { try { await p; return 'no-error' } catch (e) { return e instanceof api.ApiError ? `${e.code}` : `other:${String(e)}` } }

// --- config safety (pure) ---
check('config: empty env → null', readSupabaseConfig({}) === null)
check('config: placeholder env → null', readSupabaseConfig({ VITE_SUPABASE_URL: 'your-supabase-project-url', VITE_SUPABASE_ANON_KEY: 'your-supabase-anon-key' }) === null)
check('config: valid env accepted', readSupabaseConfig({ VITE_SUPABASE_URL: 'https://abc.supabase.co', VITE_SUPABASE_ANON_KEY: jwt({ role: 'anon' }, 'x') })?.url === 'https://abc.supabase.co')
let threw = false; try { readSupabaseConfig({ VITE_SUPABASE_URL: 'https://abc.supabase.co', VITE_SUPABASE_ANON_KEY: jwt({ role: 'service_role' }, 'x') }) } catch (e) { threw = e instanceof SupabaseConfigError }
check('config: service_role JWT rejected', threw)
threw = false; try { readSupabaseConfig({ VITE_SUPABASE_URL: 'https://abc.supabase.co', VITE_SUPABASE_ANON_KEY: 'sb_secret_fake' }) } catch (e) { threw = e instanceof SupabaseConfigError }
check('config: sb_secret_ key rejected', threw)
check('localize: no cross-language fallback', api.localize({ en: 'x' }, 'ar') === null && api.localize({ ar: 'س' }, 'ar') === 'س')

// --- public reads as anon through the REAL REST layer ---
const projects = await api.getPublishedProjects(anon)
check('anon getPublishedProjects → 1 published project', projects.length === 1 && projects[0].slug === 'pub-private-client', JSON.stringify(projects.map((p) => p.slug)))
check('anon: private client_name is null', projects[0]?.client_name === null)
check('anon: response has no status/client_publishable/storage fields', !('status' in projects[0]) && !('client_publishable' in projects[0]))
check('anon getPublishedProjectBySlug(published) found', (await api.getPublishedProjectBySlug('pub-private-client', anon))?.id !== undefined)
check('anon getPublishedProjectBySlug(draft) → null', (await api.getPublishedProjectBySlug('draft-project', anon)) === null)
check('anon getPublishedProjectBySlug(unknown) → null', (await api.getPublishedProjectBySlug('nope-nope', anon)) === null)
const imgs = await api.getProjectImages(projects[0].id, anon)
check('anon getProjectImages → only public copy (1), no storage_path', imgs.length === 1 && !('storage_path' in imgs[0]))
check('anon getCategories → 1', (await api.getCategories(anon)).length === 1)
check('anon getPublishedServices → only published (1)', (await api.getPublishedServices(anon)).length === 1)
const settings = await api.getPublicSettings(anon)
check('anon getPublicSettings: contact keys present & null, private hidden', settings.contact_whatsapp === null && settings.contact_email === null && !('test_private' in settings), JSON.stringify(settings))
check('publicImageUrl builds a public-bucket URL', api.publicImageUrl('a/b.webp', anon).includes('/storage/v1/object/public/project-media-public/a/b.webp'))

// --- forbidden direct access ---
check('anon direct SELECT projects → 42501', (await anon.from('projects').select('client_name')).error?.code === '42501')
check('anon direct SELECT inquiries → 42501', (await anon.from('inquiries').select('*')).error?.code === '42501')
check('anon UPDATE inquiries → 42501', (await anon.from('inquiries').update({ status: 'read' }).eq('lang', 'en')).error?.code === '42501')
check('anon DELETE projects → 42501', (await anon.from('projects').delete().eq('slug', 'draft-project')).error?.code === '42501')
check('anon INSERT admin_users → 42501', (await anon.from('admin_users').insert({ user_id: ADMIN })).error?.code === '42501')
check('non-admin authenticated: projects → [] (RLS)', ((await other.from('projects').select('*')).data ?? []).length === 0)

// --- inquiries ---
check('anon submitInquiry (email) succeeds', (await code(api.submitInquiry({ name: ' Test Visitor ', email: 'v@example.test', message: 'Hello', lang: 'en' }, anon))) === 'no-error')
check('anon submitInquiry (phone only, empty email) succeeds', (await code(api.submitInquiry({ name: 'P', email: '  ', phone: '+212 600 000 000', message: 'Hi', lang: 'ar', serviceKey: 'design-branding' }, anon))) === 'no-error')
check('anon submitInquiry without contact → validation (23514)', (await code(api.submitInquiry({ name: 'N', message: 'm', lang: 'fr' }, anon))) === '23514')
const rows = (await admin.from('inquiries').select('*')).data ?? []
check('admin reads the 2 inquiries; name trimmed; status=new', rows.length === 2 && rows.every((r) => r.status === 'new') && rows.some((r) => r.name === 'Test Visitor'), JSON.stringify(rows.map((r) => r.name)))
check('admin sees draft + published projects incl. private client_name', ((await admin.from('projects').select('*')).data ?? []).length === 2 && ((await admin.from('projects').select('client_name').eq('slug', 'draft-project')).data ?? [])[0]?.client_name === 'Secret Client')
check('admin marks inquiry read', !(await admin.from('inquiries').update({ status: 'read' }).eq('lang', 'en')).error)
let limited = false
for (let i = 0; i < 40 && !limited; i++) {
  limited = (await code(api.submitInquiry({ name: `F${i}`, email: `f${i}@example.test`, message: 'x', lang: 'en' }, anon))) === 'P0001'
}
check('flood guard: ApiError.isRateLimited surfaced through API layer', limited)

let fail = 0
for (const [n, ok, info] of results) { if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${info ? '  -> ' + info : ''}`) }
console.log(`\n${results.length - fail}/${results.length} passed`)
process.exit(fail ? 1 : 0)
