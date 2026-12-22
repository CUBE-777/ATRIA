/**
 * Phase 6 browser tests: real headless Chromium (Playwright) driving PRODUCTION builds of the app against
 * a MOCKED Supabase Auth + REST API (mock.mjs). NOT part of package.json (same convention as phases 4/5).
 *
 * Proves: UI behaviour of admin login/session/logout/guard, ar/fr/en + RTL/LTR, responsive shell, a11y, lazy loading.
 * Does NOT prove: anything about a real Supabase project (real GoTrue responses, real RLS, real JWTs, real CORS).
 * See README.md.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { makeRunner, serve } from '../phase4/lib.mjs'
import { ADMIN_EMAIL, ADMIN_PASSWORD, MOCK_ANON_KEY, USER_EMAIL, USER_PASSWORD, installAuthMock, newAuthMock } from './mock.mjs'

const TOOLS = process.env.ATRIA_TOOLS
const DIST_MOCK = process.env.ATRIA_DIST_MOCK // built WITH VITE_SUPABASE_URL=https://mock.supabase.test
const DIST_PLAIN = process.env.ATRIA_DIST_PLAIN // built WITHOUT Supabase env
const SHOTS = process.env.ATRIA_SHOTS
if (!TOOLS || !DIST_MOCK || !DIST_PLAIN) throw new Error('Set ATRIA_TOOLS, ATRIA_DIST_MOCK, ATRIA_DIST_PLAIN (see README.md)')
const require = createRequire(path.join(TOOLS, 'x.js'))
const { chromium } = require('playwright-core')
const esbuild = require('esbuild')
const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })

// Real locale strings bundled from the source so expectations follow the shipped copy.
const root = path.resolve(import.meta.dirname, '../..')
const adminT = {}
const pubT = {}
for (const lang of ['ar', 'fr', 'en']) {
  for (const [target, entry, exportName, prefix] of [
    [adminT, `src/admin/i18n/${lang}.ts`, `admin${lang[0].toUpperCase()}${lang.slice(1)}`, 'admin'],
    [pubT, `src/i18n/locales/${lang}.ts`, lang, 'pub'],
  ]) {
    const out = path.join(TOOLS, `p6-${prefix}-${lang}.mjs`)
    await esbuild.build({ entryPoints: [path.join(root, entry)], bundle: true, format: 'esm', outfile: out, logLevel: 'error' })
    target[lang] = (await import(pathToFileURL(out).href))[exportName]
  }
}

const { results, check } = makeRunner()
/** Runs one test section; an exception becomes a FAILED check instead of aborting the whole run. */
let sectionCount = 0
const MAX_SECTIONS = Number(process.env.ATRIA_MAX_SECTIONS ?? 0) // optional: run only the first N sections (quick mutation checks)
async function section(line, fn) {
  if (MAX_SECTIONS && ++sectionCount > MAX_SECTIONS) return
  try { await fn() } catch (error) { check(`SECTION ERROR (run.mjs:${line})`, false, String(error?.message ?? error).split('\n')[0]) }
}
const LANGS = (process.env.ATRIA_LANGS ?? 'ar,fr,en').split(',')
const DIR = { ar: 'rtl', fr: 'ltr', en: 'ltr' }
const servers = [await serve(DIST_MOCK, 4821), await serve(DIST_PLAIN, 4822)]
const MOCK = 'http://localhost:4821'
const PLAIN = 'http://localhost:4822'

let launchOptions = {}
if (process.env.ATRIA_USE_SPARTICUZ === '1') {
  const mod = require('@sparticuz/chromium')
  const sp = mod.default ?? mod
  launchOptions = { executablePath: await sp.executablePath(), args: sp.args }
}
const browser = await chromium.launch(launchOptions)

/** All mock requests of the whole run, to prove nothing unexpected (e.g. sign-up) was ever called. */
const everyRequest = []

async function newSession({ width = 1280, mock = newAuthMock(), lang, network = true, context: existing } = {}) {
  const context = existing ?? (await browser.newContext({ viewport: { width, height: 900 } }))
  if (!existing) {
    if (network) await installAuthMock(context, mock)
    // Flag (in sessionStorage, so it survives reloads) if ANY admin chrome was ever rendered.
    await context.addInitScript((forcedLang) => {
      const flag = () => { try { if (document.querySelector('.admin-sidebar,.admin-header,.admin-main')) sessionStorage.setItem('__sawAdminChrome', '1') } catch { /* ignore */ } }
      new MutationObserver(flag).observe(document, { childList: true, subtree: true })
      if (forcedLang) { try { if (!localStorage.getItem('atria.admin.lang')) localStorage.setItem('atria.admin.lang', forcedLang) } catch { /* ignore */ } }
    }, lang ?? null)
  }
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('console', (msg) => { if (msg.type() === 'error' && !msg.text().includes('Failed to load resource')) errors.push(msg.text()) })
  const requested = []
  page.on('request', (request) => requested.push(request.url()))
  return { page, context, mock, errors, requested }
}
const settle = async (page) => { await page.waitForLoadState('networkidle').catch(() => undefined); await page.waitForTimeout(150) }
const goto = async (s, url) => { await s.page.goto(url); await settle(s.page) }
/** Pushes the stored access token to "expires in 10 s" so supabase-js treats it as expiring (refresh path). */
const makeExpiring = (page) => page.evaluate(() => { const k = Object.keys(localStorage).find((x) => /^sb-.*-auth-token$/.test(x)); const v = JSON.parse(localStorage.getItem(k)); v.expires_at = Math.floor(Date.now() / 1000) + 10; localStorage.setItem(k, JSON.stringify(v)) })
const until = async (page, fn, arg, ms = 6000) => { try { await page.waitForFunction(fn, arg, { timeout: ms }); return true } catch { return false } }
const urlIs = (page, pathname, ms = 6000) => until(page, (p) => location.pathname === p, pathname, ms)
const sawChrome = (page) => page.evaluate(() => sessionStorage.getItem('__sawAdminChrome') === '1')
const clearSaw = (page) => page.evaluate(() => sessionStorage.removeItem('__sawAdminChrome'))
const hasDashboard = (page) => page.evaluate(() => !!document.querySelector('.admin-sidebar') && !!document.querySelector('.admin-main'))
const h1 = (page) => page.locator('h1').first().textContent().catch(() => null)
const submit = (page) => page.locator('.admin-login__form button[type=submit]')
async function fillLogin(page, email, password) {
  await page.fill('input[name=email]', email)
  await page.fill('input[name=password]', password)
}
async function login(page, email = ADMIN_EMAIL, password = ADMIN_PASSWORD) {
  await fillLogin(page, email, password)
  await submit(page).click()
}
const storageKeys = (page) => page.evaluate(() => Object.keys(localStorage))
const authKey = (keys) => keys.find((k) => /^sb-.*-auth-token$/.test(k))
const reqs = (mock, p) => mock.requests.filter((r) => r.path === p)
const axeViolations = async (page) => {
  await page.evaluate(axeSource)
  return page.evaluate(async () => (await window.axe.run(document)).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`))
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }) }
const finish = (s) => { everyRequest.push(...s.mock.requests); return s.context.close() }
/** Seeds a stored session by really logging in once, then returns the storage so a fresh page can restore it. */
async function loggedInSession(opts = {}, email = ADMIN_EMAIL, password = ADMIN_PASSWORD) {
  const s = await newSession(opts)
  await goto(s, `${MOCK}/admin/login`)
  await login(s.page, email, password)
  await s.page.waitForTimeout(600)
  return s
}

// ======================================================================================
// 0. Static checks of the production build (lazy-loading boundary, secrets)
// ======================================================================================
await section(117, async () => {
  const assets = fs.readdirSync(path.join(DIST_MOCK, 'assets'))
  const read = (f) => fs.readFileSync(path.join(DIST_MOCK, 'assets', f), 'utf8')
  const main = read(assets.find((f) => /^index-.*\.js$/.test(f)))
  const adminChunk = read(assets.find((f) => /^AdminApp-.*\.js$/.test(f)))
  const adminCss = assets.find((f) => /^AdminApp-.*\.css$/.test(f))
  const mainCss = read(assets.find((f) => /^index-.*\.css$/.test(f)))
  check('lazy: admin chunk exists as its own JS file', !!adminChunk)
  check('lazy: admin chunk has its own CSS file (public CSS does not carry admin styles)', !!adminCss && !mainCss.includes('.admin-sidebar'))
  check('lazy: main bundle has no Supabase client code', !/supabase-js|x-client-info|postgrest|auth\/v1|rest\/v1/i.test(main))
  check('lazy: main bundle has no admin UI strings or admin components', !main.includes('Administrator sign-in') && !main.includes('admin-sidebar') && !main.includes('is_admin'))
  check('lazy: admin chunk holds the login/guard code', adminChunk.includes('is_admin') && adminChunk.includes('admin-login'))
  const everything = assets.filter((f) => f.endsWith('.js')).map(read).join('\n')
  check('secrets: no JWT-like token or sb_secret_ key literal in built JS', !/eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}/.test(everything) && !/sb_secret_[A-Za-z0-9]{10,}/.test(everything))
  check('secrets: the only key baked in is the mock anon key', everything.includes(MOCK_ANON_KEY))
  check('security: no sign-up/OTP/OAuth call is made by app code', !/auth\.signUp|signInWithOtp|signInWithOAuth|resetPasswordForEmail|admin\.createUser/.test(adminChunk + main))
  check('security: no registration route exists in the admin routes', !/path:\s*["']?(register|signup|sign-up)/i.test(adminChunk))
})

// ======================================================================================
// 1. Unauthenticated access to /admin (guard)
// ======================================================================================
await section(139, async () => {
  for (const target of ['/admin', '/admin/', '/admin/portfolio', '/admin/content', '/admin/does/not/exist', '/admin/register', '/admin/signup']) {
    const s = await newSession()
    await goto(s, `${MOCK}${target}`)
    check(`[guard] unauthenticated ${target} → /admin/login`, await urlIs(s.page, '/admin/login'))
    await s.page.waitForTimeout(300)
    check(`[guard] ${target}: login form shown, dashboard never rendered`, (await s.page.locator('.admin-login__form').count()) === 1 && !(await hasDashboard(s.page)) && !(await sawChrome(s.page)))
    check(`[guard] ${target}: no admin data/rpc requests before sign-in`, s.mock.requests.every((r) => !r.path.startsWith('/rest/v1/rpc')) && reqs(s.mock, '/auth/v1/user').length === 0)
    await finish(s)
  }
  const s = await newSession()
  await goto(s, `${MOCK}/admin/login`)
  const text = await s.page.locator('main').textContent()
  check('[guard] login page has no sign-up / register / forgot-password UI', !/sign.?up|register|create account|forgot|inscri|mot de passe oubli|نسيت|إنشاء حساب/i.test(text ?? '') && (await s.page.locator('main a').count()) === 2)
  check('[guard] login <meta name=robots> is noindex,nofollow', (await s.page.locator('meta[name=robots]').getAttribute('content')) === 'noindex, nofollow')
  await finish(s)
})

// ======================================================================================
// 2. Login: validation, invalid credentials, errors, success
// ======================================================================================
await section(160, async () => {
  const s = await newSession({ lang: 'en' })
  const A = adminT.en.login
  await goto(s, `${MOCK}/admin/login`)
  const { page, mock } = s
  await submit(page).click()
  check('[login] empty submit shows both field errors', (await page.locator('.field__error').count()) === 2)
  check('[login] empty submit: errors wired with aria-invalid/aria-describedby', (await page.locator('input[aria-invalid=true][aria-describedby]').count()) === 2)
  check('[login] empty submit: focus moves to the first invalid field (email)', await page.evaluate(() => document.activeElement?.getAttribute('name') === 'email'))
  check('[login] empty submit: no network request to the auth server', mock.requests.length === 0)
  await page.fill('input[name=email]', 'not-an-email')
  await page.fill('input[name=password]', 'x')
  await submit(page).click()
  check('[login] invalid email format → email error text', (await page.locator('.field__error').first().textContent()) === A.errors.emailInvalid && mock.requests.length === 0)
  await page.fill('input[name=email]', ADMIN_EMAIL)
  await page.fill('input[name=password]', '')
  await submit(page).click()
  check('[login] missing password → password error, focus on password', (await page.locator('.field__error').first().textContent()) === A.errors.passwordRequired && (await page.evaluate(() => document.activeElement?.getAttribute('name'))) === 'password')

  // wrong password
  await fillLogin(page, ADMIN_EMAIL, 'wrong-password')
  await submit(page).click()
  await page.waitForSelector('.form-alert')
  check('[login] wrong password → generic invalid-credentials alert', (await page.locator('.form-alert').textContent()).includes(A.errors.invalid))
  check('[login] wrong password: stays on /admin/login, no session stored', new URL(page.url()).pathname === '/admin/login' && !authKey(await storageKeys(page)))
  check('[login] wrong password: password field is cleared, focus returns to it', (await page.inputValue('input[name=password]')) === '' && (await page.evaluate(() => document.activeElement?.getAttribute('name'))) === 'password')
  check('[login] wrong password: no dashboard, no is_admin call', !(await sawChrome(page)) && reqs(mock, '/rest/v1/rpc/is_admin').length === 0)
  const firstMsg = await page.locator('.form-alert').textContent()
  await fillLogin(page, 'nobody@example.test', 'whatever-123')
  await submit(page).click()
  await page.waitForTimeout(400)
  check('[login] unknown email → IDENTICAL message (no account enumeration)', (await page.locator('.form-alert').textContent()) === firstMsg)

  // rate limit / server / network
  for (const [mode, key] of [['rate', 'rateLimited'], ['server', 'server'], ['abort', 'network']]) {
    mock.loginMode = mode
    await fillLogin(page, ADMIN_EMAIL, ADMIN_PASSWORD)
    await submit(page).click()
    check(`[login] ${mode} → "${key}" message`, await until(page, (t) => document.querySelector('.form-alert')?.textContent?.includes(t), A.errors[key]))
    check(`[login] ${mode}: button usable again, no session`, !(await submit(page).isDisabled()) && !authKey(await storageKeys(page)))
  }
  mock.loginMode = 'ok'

  // password request shape
  const before = reqs(mock, '/auth/v1/token').length
  await fillLogin(page, ADMIN_EMAIL, ADMIN_PASSWORD)
  await submit(page).click()
  check('[login] success → redirected to /admin dashboard', await urlIs(page, '/admin'))
  await page.waitForSelector('.admin-main h1')
  check('[login] success: dashboard h1 is the dashboard title', (await h1(page)) === adminT.en.dashboard.title)
  const tokenReqs = reqs(mock, '/auth/v1/token').slice(before)
  check('[login] exactly one password-grant request for one submit', tokenReqs.length === 1 && tokenReqs[0].search.includes('grant_type=password'))
  check('[login] password-grant request used ONLY the anon key (apikey header)', tokenReqs[0].headers['apikey'] === MOCK_ANON_KEY)
  check('[login] access verified with the Auth server (GET /auth/v1/user)', reqs(mock, '/auth/v1/user').length >= 1)
  const rpcCall = reqs(mock, '/rest/v1/rpc/is_admin').at(-1)
  const issued = [...mock.tokens.keys()].at(-1)
  check('[login] authorization asked the database: POST rpc/is_admin with the USER access token', !!rpcCall && rpcCall.headers['authorization'] === `Bearer ${issued}` && rpcCall.headers['apikey'] === MOCK_ANON_KEY)
  const key = authKey(await storageKeys(page))
  check('[login] session persisted by supabase-js (sb-…-auth-token)', !!key)
  const stored = await page.evaluate((k) => localStorage.getItem(k), key)
  check('[login] stored session holds the user token, no service/secret key', stored.includes('access_token') && !/service_role|sb_secret_/.test(stored))
  check('[login] password is not stored anywhere (localStorage/sessionStorage)', !(await page.evaluate((pw) => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]).includes(pw), ADMIN_PASSWORD)))
  check('[login] header shows the signed-in admin email', (await page.locator('.admin-header .admin-account__email').textContent()) === ADMIN_EMAIL)
  check('[login] no JS errors during the whole flow', s.errors.length === 0, s.errors.join(' | '))
  // already signed in → login page bounces to dashboard
  await goto(s, `${MOCK}/admin/login`)
  check('[login] signed-in admin visiting /admin/login is sent to /admin', await urlIs(page, '/admin'))
  await finish(s)
})

// double submit
await section(231, async () => {
  const s = await newSession({ lang: 'en' })
  s.mock.delayMs = 300
  await goto(s, `${MOCK}/admin/login`)
  await fillLogin(s.page, ADMIN_EMAIL, ADMIN_PASSWORD)
  await s.page.locator('input[name=password]').press('Enter')
  await s.page.locator('input[name=password]').press('Enter')
  await submit(s.page).click({ force: true }).catch(() => undefined)
  await urlIs(s.page, '/admin', 8000)
  check('[login] double Enter + click → exactly 1 password-grant request', reqs(s.mock, '/auth/v1/token').filter((r) => r.search.includes('password')).length === 1)
  await finish(s)
})
// busy state is announced
await section(244, async () => {
  const s = await newSession({ lang: 'en' })
  s.mock.delayMs = 600
  await goto(s, `${MOCK}/admin/login`)
  await fillLogin(s.page, ADMIN_EMAIL, ADMIN_PASSWORD)
  await submit(s.page).click()
  await s.page.waitForTimeout(150)
  check('[login] while signing in: button disabled, label changes, form aria-busy', (await submit(s.page).isDisabled()) && (await submit(s.page).textContent()) === adminT.en.login.submitting && (await s.page.locator('form').getAttribute('aria-busy')) === 'true')
  await finish(s)
})

// redirect back to the requested page (and only to admin pages)
await section(256, async () => {
  const s = await newSession({ lang: 'en' })
  await goto(s, `${MOCK}/admin/portfolio`)
  await urlIs(s.page, '/admin/login')
  await login(s.page)
  check('[login] returns to the originally requested admin page (/admin/portfolio)', await urlIs(s.page, '/admin/portfolio'))
  await finish(s)
})

// ======================================================================================
// 3. Authenticated NON-admin
// ======================================================================================
await section(268, async () => {
  const s = await newSession({ lang: 'en' })
  const A = adminT.en.login
  await goto(s, `${MOCK}/admin/login`)
  await login(s.page, USER_EMAIL, USER_PASSWORD)
  await s.page.waitForSelector('[data-notice=forbidden]', { timeout: 6000 }).catch(() => undefined)
  check('[non-admin] valid non-admin credentials → "not authorized" notice on the login page', (await s.page.locator('[data-notice=forbidden]').count()) === 1 && (await s.page.locator('[data-notice=forbidden]').textContent()).includes(A.notices.forbidden))
  check('[non-admin] stays on /admin/login; dashboard chrome never rendered', new URL(s.page.url()).pathname === '/admin/login' && !(await sawChrome(s.page)) && !(await hasDashboard(s.page)))
  await s.page.waitForTimeout(400)
  check('[non-admin] session is cleared from the browser (no auth key left)', !authKey(await storageKeys(s.page)))
  check('[non-admin] the database was asked (is_admin) and answered false', reqs(s.mock, '/rest/v1/rpc/is_admin').length === 1)
  check('[non-admin] notice uses role=status and form is usable again', (await s.page.locator('[data-notice=forbidden]').getAttribute('role')) === 'status' && !(await submit(s.page).isDisabled()))
  for (const target of ['/admin', '/admin/portfolio']) {
    await goto(s, `${MOCK}${target}`)
    check(`[non-admin] ${target} → login (no access)`, await urlIs(s.page, '/admin/login'))
  }
  check('[non-admin] still no dashboard after navigating to protected routes', !(await sawChrome(s.page)))
  await finish(s)
})
// non-admin session ALREADY stored (e.g. from an earlier visit) → visiting /admin denies access
await section(288, async () => {
  const seed = await newSession({ lang: 'en' })
  // the seed context logs the non-admin user in via a direct API-level path: log in on the login page, then keep storage
  await goto(seed, `${MOCK}/admin/login`)
  // simulate a stored non-admin session WITHOUT the app clearing it: sign in at API level through the page's own supabase-less fetch
  const session = await seed.page.evaluate(async ({ origin, anon, email, password }) => {
    const r = await fetch(`${origin}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: anon, 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) })
    return r.json()
  }, { origin: 'https://mock.supabase.test', anon: MOCK_ANON_KEY, email: USER_EMAIL, password: USER_PASSWORD })
  await seed.page.evaluate(({ key, value }) => localStorage.setItem(key, JSON.stringify(value)), { key: 'sb-mock-auth-token', value: session })
  await goto(seed, `${MOCK}/admin`)
  check('[non-admin stored] stored non-admin session → /admin sends the user to login', await urlIs(seed.page, '/admin/login'))
  await seed.page.waitForTimeout(500)
  check('[non-admin stored] "not authorized" notice shown, dashboard never rendered', (await seed.page.locator('[data-notice=forbidden]').count()) === 1 && !(await sawChrome(seed.page)))
  check('[non-admin stored] stored session removed', !authKey(await storageKeys(seed.page)))
  await finish(seed)
})

// ======================================================================================
// 4. Forged / tampered / expired / missing sessions
// ======================================================================================
await section(309, async () => {
  // forged: a made-up session claiming admin in its own metadata, token unknown to the server
  const s = await newSession({ lang: 'en' })
  await goto(s, `${MOCK}/admin/login`)
  const nowS = Math.floor(Date.now() / 1000)
  const forged = {
    access_token: 'forged.token.value', refresh_token: 'forged-refresh', token_type: 'bearer', expires_in: 3600, expires_at: nowS + 3600,
    user: { id: '00000000-0000-4000-8000-0000000000a1', aud: 'authenticated', role: 'authenticated', email: ADMIN_EMAIL, app_metadata: { role: 'admin' }, user_metadata: { role: 'admin', is_admin: true }, created_at: '2026-01-01T00:00:00Z' },
  }
  await s.page.evaluate((v) => localStorage.setItem('sb-mock-auth-token', JSON.stringify(v)), forged)
  await goto(s, `${MOCK}/admin`)
  check('[forged] forged "admin" session in storage → login (server rejects the token)', await urlIs(s.page, '/admin/login'))
  await s.page.waitForTimeout(400)
  check('[forged] dashboard chrome never rendered despite admin claims in local metadata', !(await sawChrome(s.page)) && !(await hasDashboard(s.page)))
  check('[forged] "session expired" notice shown, forged session removed', (await s.page.locator('[data-notice=expired]').count()) === 1 && !authKey(await storageKeys(s.page)))
  check('[forged] the Auth server was asked (GET /auth/v1/user) — client claims are not trusted', reqs(s.mock, '/auth/v1/user').length >= 1)
  await finish(s)
})
await section(327, async () => {
  // valid token of a NON-admin whose local metadata was edited to claim admin
  const s = await newSession({ lang: 'en' })
  await goto(s, `${MOCK}/admin/login`)
  const session = await s.page.evaluate(async ({ origin, anon, email, password }) => (await fetch(`${origin}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: anon, 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) })).json(), { origin: 'https://mock.supabase.test', anon: MOCK_ANON_KEY, email: USER_EMAIL, password: USER_PASSWORD })
  session.user.app_metadata = { role: 'admin', provider: 'email' }
  session.user.user_metadata = { is_admin: true, role: 'admin' }
  await s.page.evaluate((v) => localStorage.setItem('sb-mock-auth-token', JSON.stringify(v)), session)
  await goto(s, `${MOCK}/admin`)
  check('[tampered] non-admin with edited local admin metadata → still denied', await urlIs(s.page, '/admin/login'))
  await s.page.waitForTimeout(400)
  check('[tampered] denied by the DATABASE answer (is_admin false), dashboard never rendered', !(await sawChrome(s.page)) && reqs(s.mock, '/rest/v1/rpc/is_admin').length === 1 && (await s.page.locator('[data-notice=forbidden]').count()) === 1)
  await finish(s)
})
await section(341, async () => {
  // garbage storage content must not crash the app
  const s = await newSession({ lang: 'en' })
  await goto(s, `${MOCK}/admin/login`)
  await s.page.evaluate(() => localStorage.setItem('sb-mock-auth-token', '{not json'))
  await goto(s, `${MOCK}/admin`)
  check('[garbage] corrupted stored session → login, no crash', (await urlIs(s.page, '/admin/login')) && (await s.page.locator('.admin-login__form').count()) === 1 && s.errors.length === 0, s.errors.join('|'))
  await finish(s)
})
await section(350, async () => {
  // missing session mid-use: storage wiped while on the dashboard (another tab/manual clear) → next navigation is guarded
  const s = await loggedInSession({ lang: 'en' })
  check('[missing] precondition: admin is on the dashboard', await urlIs(s.page, '/admin'))
  await s.page.evaluate(() => localStorage.clear())
  await goto(s, `${MOCK}/admin/content`)
  check('[missing] storage cleared, reload of a protected page → login', await urlIs(s.page, '/admin/login'))
  await finish(s)
})

// ======================================================================================
// 5. Session persistence and restoration; refresh; expiry mid-session
// ======================================================================================
await section(363, async () => {
  const s = await loggedInSession({ lang: 'en' })
  const { page, mock } = s
  check('[restore] precondition: logged in', await urlIs(page, '/admin') && (await hasDashboard(page)))
  const pwGrants = () => reqs(mock, '/auth/v1/token').filter((r) => r.search.includes('password')).length
  const grants = pwGrants()
  await page.reload()
  await page.waitForSelector('.admin-main h1')
  check('[restore] reload keeps the admin signed in (dashboard, no login form)', (await h1(page)) === adminT.en.dashboard.title && (await page.locator('.admin-login__form').count()) === 0)
  check('[restore] restoration made NO new password sign-in', pwGrants() === grants)
  check('[restore] restored session is re-verified with Auth server AND is_admin()', reqs(mock, '/auth/v1/user').length >= 2 && reqs(mock, '/rest/v1/rpc/is_admin').length >= 2)
  await goto(s, `${MOCK}/admin/content`)
  await page.waitForSelector('.admin-main h1')
  check('[restore] deep link to a protected page works with a stored session', new URL(page.url()).pathname === '/admin/content' && (await h1(page)) === adminT.en.nav.content)
  // second tab in the same browser profile
  const tab2 = await s.context.newPage()
  await tab2.goto(`${MOCK}/admin/portfolio`)
  await tab2.waitForSelector('.admin-main h1', { timeout: 6000 }).catch(() => undefined)
  check('[restore] a second tab shares the session (no login prompt)', new URL(tab2.url()).pathname === '/admin/portfolio' && (await tab2.locator('.admin-main h1').count()) === 1)
  await tab2.close()
  check('[restore] no JS errors', s.errors.length === 0, s.errors.join(' | '))
  await finish(s)
})
await section(386, async () => {
  // access token (almost) expired but refresh token valid → restored through a refresh
  const mock = newAuthMock()
  const s = await loggedInSession({ lang: 'en', mock })
  const refreshBefore = reqs(mock, '/auth/v1/token').filter((r) => r.search.includes('refresh_token')).length
  await makeExpiring(s.page)
  await s.page.reload()
  await s.page.waitForSelector('.admin-main h1', { timeout: 8000 }).catch(() => undefined)
  const refreshAfter = reqs(mock, '/auth/v1/token').filter((r) => r.search.includes('refresh_token')).length
  check('[expired access token] restore triggered a refresh-token grant', refreshAfter > refreshBefore)
  check('[expired access token] still signed in after the refresh', (await hasDashboard(s.page)) && new URL(s.page.url()).pathname === '/admin')
  await finish(s)
})
await section(399, async () => {
  // refresh token revoked server-side, then page reload → signed out (missing/expired session at startup)
  const mock = newAuthMock()
  const s = await loggedInSession({ lang: 'en', mock })
  mock.revokeAll()
  await makeExpiring(s.page)
  await clearSaw(s.page)
  await s.page.reload()
  check('[expired at start] revoked/expired session at startup → login', await urlIs(s.page, '/admin/login'))
  await s.page.waitForTimeout(400)
  check('[expired at start] dashboard never rendered, stored session removed', !(await sawChrome(s.page)) && !authKey(await storageKeys(s.page)))
  await finish(s)
})
await section(412, async () => {
  // expiry WHILE using the dashboard: server revokes, tab becomes visible again → supabase-js tries to refresh and fails
  const mock = newAuthMock()
  const s = await loggedInSession({ lang: 'en', mock })
  check('[expired mid-session] precondition: dashboard open', await hasDashboard(s.page))
  mock.revokeAll()
  await makeExpiring(s.page)
  await s.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange', { bubbles: true })))
  check('[expired mid-session] failed refresh → redirected to login', await urlIs(s.page, '/admin/login', 8000))
  check('[expired mid-session] "session expired" notice shown, dashboard removed', (await s.page.locator('[data-notice=expired]').count()) === 1 && !(await hasDashboard(s.page)))
  check('[expired mid-session] expired text is the translated string', (await s.page.locator('[data-notice=expired]').textContent()).includes(adminT.en.login.notices.expired))
  await finish(s)
})
await section(425, async () => {
  // admin right revoked mid-session (row removed from admin_users): next token refresh re-checks is_admin
  const mock = newAuthMock()
  const s = await loggedInSession({ lang: 'en', mock })
  mock.users[ADMIN_EMAIL].isAdmin = false
  await makeExpiring(s.page)
  await s.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange', { bubbles: true })))
  check('[admin revoked mid-session] next refresh re-verifies is_admin → login with "not authorized"', (await urlIs(s.page, '/admin/login', 8000)) && (await s.page.waitForSelector('[data-notice=forbidden]', { timeout: 4000 }).then(() => true).catch(() => false)))
  check('[admin revoked mid-session] dashboard removed and session cleared', !(await hasDashboard(s.page)) && !authKey(await storageKeys(s.page)))
  await finish(s)
})

// ======================================================================================
// 6. Verification failures are NOT access
// ======================================================================================
for (const [label, set] of [['is_admin 500', (m) => { m.rpcMode = 'server' }], ['is_admin network error', (m) => { m.rpcMode = 'abort' }], ['getUser 500', (m) => { m.userMode = 'server' }], ['getUser network error', (m) => { m.userMode = 'abort' }]]) {
  await section("verify-error", async () => {
  const s = await loggedInSession({ lang: 'en' })
  await clearSaw(s.page)
  set(s.mock)
  await s.page.reload()
  await s.page.waitForSelector('[role=alert] h1', { timeout: 8000 }).catch(() => undefined)
  check(`[verify error] ${label}: "could not verify" screen, NOT the dashboard`, (await s.page.locator('[role=alert] h1').textContent().catch(() => null)) === adminT.en.verifyError.title && !(await sawChrome(s.page)))
  s.mock.rpcMode = 'ok'; s.mock.userMode = 'ok'
  await s.page.getByRole('button', { name: adminT.en.common?.retry ?? pubT.en.common.retry }).click()
  check(`[verify error] ${label}: Retry recovers into the dashboard once the server answers`, (await s.page.waitForSelector('.admin-main h1', { timeout: 6000 }).then(() => true).catch(() => false)) && (await hasDashboard(s.page)))
  await finish(s)
  })
}
await section(452, async () => {
  const s = await loggedInSession({ lang: 'en' })
  s.mock.rpcMode = 'server'
  await s.page.reload()
  await s.page.waitForSelector('[role=alert] h1').catch(() => undefined)
  await s.page.getByRole('button', { name: adminT.en.header.logout }).click()
  check('[verify error] Sign out from the error screen works', await urlIs(s.page, '/admin/login') && !authKey(await storageKeys(s.page)))
  await finish(s)
})

// ======================================================================================
// 7. Logout
// ======================================================================================
await section(465, async () => {
  const s = await loggedInSession({ lang: 'en' })
  const { page, mock } = s
  await clearSaw(page)
  await page.getByRole('button', { name: adminT.en.header.logout }).click()
  check('[logout] → /admin/login', await urlIs(page, '/admin/login'))
  await page.waitForTimeout(300)
  const logout = reqs(mock, '/auth/v1/logout')
  check('[logout] server-side sign-out request sent (global scope, revokes refresh tokens)', logout.length === 1 && logout[0].search.includes('scope=global') && [...mock.refresh.values()].every((t) => t.revoked))
  check('[logout] stored session removed from the browser', !authKey(await storageKeys(page)))
  check('[logout] "signed out" notice shown (translated)', (await page.locator('[data-notice=signedOut]').textContent()).includes(adminT.en.login.notices.signedOut))
  check('[logout] dashboard removed from the DOM', !(await hasDashboard(page)))
  await goto(s, `${MOCK}/admin`)
  check('[logout] /admin after logout → login', await urlIs(page, '/admin/login'))
  await page.goBack().catch(() => undefined)
  await page.waitForTimeout(500)
  check('[logout] Back button never reveals the dashboard', !(await hasDashboard(page)) && !(await sawChrome(page)))
  // the old tokens are dead server-side
  check('[logout] the previous access token no longer works (server revoked it)', [...mock.tokens.values()].every((t) => t.revoked))
  // sign in again works
  await goto(s, `${MOCK}/admin/login`)
  await login(page)
  check('[logout] signing in again works', await urlIs(page, '/admin'))
  await finish(s)
})
await section(490, async () => {
  // logout while the server is unreachable: still signed out locally
  const s = await loggedInSession({ lang: 'en' })
  s.mock.logoutMode = 'abort'
  await s.page.getByRole('button', { name: adminT.en.header.logout }).click()
  check('[logout offline] server unreachable → still signed out and redirected', await urlIs(s.page, '/admin/login'))
  await s.page.waitForTimeout(300)
  check('[logout offline] local session removed even though the server call failed', !authKey(await storageKeys(s.page)))
  await goto(s, `${MOCK}/admin`)
  check('[logout offline] /admin is guarded afterwards', await urlIs(s.page, '/admin/login'))
  await finish(s)
})
await section(502, async () => {
  // logout in one tab signs the other tab out
  const s = await loggedInSession({ lang: 'en' })
  const tab2 = await s.context.newPage()
  await tab2.goto(`${MOCK}/admin/content`)
  await tab2.waitForSelector('.admin-main h1', { timeout: 6000 }).catch(() => undefined)
  await s.page.getByRole('button', { name: adminT.en.header.logout }).click()
  await urlIs(s.page, '/admin/login')
  check('[logout] other tab is signed out as well (storage event)', await urlIs(tab2, '/admin/login', 8000))
  await finish(s)
})

// ======================================================================================
// 8. Supabase not configured (plain build)
// ======================================================================================
await section(517, async () => {
  const s = await newSession({ lang: 'en', network: false })
  await goto(s, `${PLAIN}/admin`)
  check('[unconfigured] /admin → login', await urlIs(s.page, '/admin/login'))
  const t = adminT.en.unconfigured
  check('[unconfigured] shows the "administration is not available" notice and NO form', (await s.page.locator('.status-notice').textContent()).includes(t.title) && (await s.page.locator('form').count()) === 0)
  check('[unconfigured] no request to any auth/REST endpoint', !s.requested.some((u) => /\/auth\/v1|\/rest\/v1/.test(u)))
  check('[unconfigured] /admin/portfolio is also not reachable', (await goto(s, `${PLAIN}/admin/portfolio`), await urlIs(s.page, '/admin/login')) && !(await sawChrome(s.page)))
  await s.context.close()
})

// ======================================================================================
// 9. Public site unaffected + admin chunk not downloaded by visitors
// ======================================================================================
await section(531, async () => {
  const s = await newSession({ lang: 'en' })
  for (const route of ['/ar', '/fr/services', '/en/solutions', '/en/about', '/ar/portfolio', '/fr/contact']) {
    await goto(s, `${MOCK}${route}`)
    await s.page.waitForSelector('main h1')
    await s.page.waitForTimeout(150)
  }
  check('[public] public pages never download the admin chunk or admin CSS', !s.requested.some((u) => /AdminApp-/.test(u)))
  check('[public] public pages never call the auth endpoints', s.mock.requests.every((r) => !r.path.startsWith('/auth/')))
  check('[public] public pages have no noindex meta (unchanged)', (await s.page.locator('meta[name=robots]').count()) === 0)
  await goto(s, `${MOCK}/ar`)
  check('[public] /ar still renders rtl Arabic home', (await s.page.evaluate(() => `${document.documentElement.lang},${document.documentElement.dir}`)) === 'ar,rtl' && (await s.page.locator('main h1').count()) === 1)
  await goto(s, `${MOCK}/xx/unknown`)
  check('[public] invalid language prefix still redirects to /ar', await urlIs(s.page, '/ar'))
  check('[public] public pages: no JS errors', s.errors.length === 0, s.errors.join(' | '))
  await finish(s)
})

// ======================================================================================
// 10. Per-language: direction, copy, shell, responsive, a11y
// ======================================================================================
for (const lang of LANGS) {
  const A = adminT[lang]
  const tag = `[${lang}]`
  const latin = /[A-Za-z]/
  const arabic = /[\u0600-\u06FF]/

  // ---- login page
  await section(559, async () => {
    const s = await newSession({ lang })
    await goto(s, `${MOCK}/admin/login`)
    const { page } = s
    check(`${tag} login: <html lang/dir>`, (await page.evaluate(() => `${document.documentElement.lang},${document.documentElement.dir}`)) === `${lang},${DIR[lang]}`)
    check(`${tag} login: h1 = translated title, one h1, one main`, (await h1(page)) === A.login.title && (await page.locator('h1').count()) === 1 && (await page.locator('main').count()) === 1)
    check(`${tag} login: labels are translated and bound to inputs`, (await page.locator('label[for]').allTextContents()).join('|') === `${A.login.email}|${A.login.password}` && (await page.getByLabel(A.login.email).count()) === 1 && (await page.getByLabel(A.login.password).count()) === 1)
    check(`${tag} login: submit label translated, document.title translated`, (await submit(page).textContent()) === A.login.submit && (await page.title()).startsWith(A.login.title))
    check(`${tag} login: email/password inputs are LTR even in ${DIR[lang]} pages, with autocomplete hints`, (await page.locator('input[name=email]').getAttribute('dir')) === 'ltr' && (await page.locator('input[name=email]').getAttribute('autocomplete')) === 'username' && (await page.locator('input[name=password]').getAttribute('autocomplete')) === 'current-password' && (await page.locator('input[name=password]').getAttribute('type')) === 'password')
    const body = (await page.locator('main').innerText()).replace(/ATRIA/g, '').replace(/العربية|Français|English/g, '')
    check(`${tag} login: language purity`, lang === 'ar' ? !latin.test(body) : !arabic.test(body), body.slice(0, 80))
    // direction of the card content
    check(`${tag} login: text aligned for ${DIR[lang]}`, (await page.locator('.admin-login__title').evaluate((el) => getComputedStyle(el).direction)) === DIR[lang])
    await submit(page).click()
    check(`${tag} login: validation messages translated`, (await page.locator('.field__error').allTextContents()).join('|') === `${A.login.errors.emailRequired}|${A.login.errors.passwordRequired}`)
    await shot(page, `${lang}-login-errors`)
    check(`${tag} login axe (empty+errors): 0 violations`, (await axeViolations(page)).length === 0, (await axeViolations(page)).join(' ; '))
    // wrong password alert axe
    await fillLogin(page, ADMIN_EMAIL, 'nope')
    await submit(page).click()
    await page.waitForSelector('.form-alert')
    check(`${tag} login: invalid-credentials alert is translated`, (await page.locator('.form-alert').textContent()).includes(A.login.errors.invalid))
    check(`${tag} login axe (credentials alert): 0 violations`, (await axeViolations(page)).length === 0, (await axeViolations(page)).join(' ; '))
    for (const width of [375, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      check(`${tag} login ${width}px: no horizontal overflow`, (await overflow(page)) <= 0, String(await overflow(page)))
    }
    // language switch + persistence
    await page.setViewportSize({ width: 1280, height: 900 })
    const target = lang === 'ar' ? 'en' : 'ar'
    await page.locator(`.admin-lang button[lang=${target}]`).click()
    check(`${tag} login: switching language updates lang/dir immediately`, (await page.evaluate(() => `${document.documentElement.lang},${document.documentElement.dir}`)) === `${target},${DIR[target]}` && (await h1(page)) === adminT[target].login.title)
    await page.reload()
    await settle(page)
    check(`${tag} login: explicit language choice survives a reload`, (await page.evaluate(() => document.documentElement.lang)) === target)
    check(`${tag} login: ${lang} page stored the preference under atria.admin.lang only`, (await page.evaluate(() => localStorage.getItem('atria.admin.lang'))) === target && (await page.evaluate(() => localStorage.getItem('atria.lang'))) === null)
    check(`${tag} login: no JS errors`, s.errors.length === 0, s.errors.join(' | '))
    await finish(s)
  })

  // ---- dashboard shell, desktop
  await section(599, async () => {
    const s = await loggedInSession({ lang })
    const { page } = s
    await page.waitForSelector('.admin-main h1')
    check(`${tag} dashboard: <html lang/dir>`, (await page.evaluate(() => `${document.documentElement.lang},${document.documentElement.dir}`)) === `${lang},${DIR[lang]}`)
    check(`${tag} dashboard: h1/intro/section title translated`, (await h1(page)) === A.dashboard.title && (await page.locator('.admin-page__intro').textContent()) === A.dashboard.intro && (await page.locator('h2').first().textContent()) === A.dashboard.sectionsTitle)
    check(`${tag} dashboard: landmarks (1 header, 1 main, nav labelled, 1 h1)`, (await page.locator('header.admin-header').count()) === 1 && (await page.locator('main').count()) === 1 && (await page.locator(`nav[aria-label="${A.nav.label}"]`).count()) === 1 && (await page.locator('h1').count()) === 1)
    check(`${tag} dashboard: sidebar nav items translated, dashboard marked current`, (await page.locator('.admin-nav .admin-nav__label').allTextContents()).join('|') === `${A.nav.dashboard}|${A.nav.portfolio}|${A.nav.content}` && (await page.locator('.admin-nav a[aria-current=page]').textContent()).includes(A.nav.dashboard))
    check(`${tag} dashboard: placeholder items say "not available yet"`, (await page.locator('.admin-nav__soon').allTextContents()).join('|') === `${A.nav.soon}|${A.nav.soon}`)
    check(`${tag} dashboard: header shows admin email + logout button + view-site link`, (await page.locator('.admin-header .admin-account__email').textContent()) === ADMIN_EMAIL && (await page.getByRole('button', { name: A.header.logout }).count()) === 1 && (await page.locator('.admin-header__site').textContent()) === A.header.viewSite)
    const mainText = await page.locator('.admin-main').innerText()
    check(`${tag} dashboard: NO invented data — main area contains no digits (no statistics/counts)`, !/[0-9\u0660-\u0669]/.test(mainText), mainText)
    check(`${tag} dashboard: no table/chart/stat elements`, (await page.locator('.admin-main table, .admin-main canvas, .admin-main svg[role=img], .admin-main [data-stat]').count()) === 0)
    check(`${tag} dashboard: planned sections are marked as not available`, (await page.locator('.admin-card__status').allTextContents()).every((x) => x === A.dashboard.status) && (await page.locator('.admin-card').count()) === 2)
    const pure = (await page.locator('.admin-main').innerText()).replace(/ATRIA/g, '')
    check(`${tag} dashboard: language purity`, lang === 'ar' ? !latin.test(pure) : !arabic.test(pure), pure.slice(0, 80))
    // layout direction: sidebar on the inline-start side
    const box = await page.locator('.admin-sidebar').boundingBox()
    const mainBox = await page.locator('.admin-body').boundingBox()
    if (lang === 'ar') check(`${tag} desktop: sidebar is on the RIGHT, content on the left (RTL)`, box.x + box.width >= 1279 && mainBox.x < box.x)
    else check(`${tag} desktop: sidebar is on the LEFT, content on the right (LTR)`, box.x <= 1 && mainBox.x >= box.width - 1)
    check(`${tag} desktop: hamburger hidden, sidebar visible, backdrop absent`, !(await page.locator('.admin-toggle').isVisible()) && (await page.locator('.admin-sidebar').isVisible()) && (await page.locator('.admin-backdrop').count()) === 0)
    check(`${tag} desktop: header language switcher visible; sidebar copy hidden (no duplicate)`, (await page.locator('.admin-header .admin-lang').isVisible()) && !(await page.locator('.admin-sidebar .admin-lang').isVisible()))
    await shot(page, `${lang}-dashboard-1280`)
    check(`${tag} dashboard axe 1280: 0 violations`, (await axeViolations(page)).length === 0, (await axeViolations(page)).join(' ; '))
    check(`${tag} dashboard: noindex meta present while in admin`, (await page.locator('meta[name=robots]').getAttribute('content')) === 'noindex, nofollow')

    // placeholder routes + unknown admin route
    for (const [route, key] of [['/admin/portfolio', 'portfolio'], ['/admin/content', 'content']]) {
      await page.locator(`.admin-nav a[href="${route}"]`).click()
      await urlIs(page, route)
      await until(page, (t) => document.querySelector('.admin-main h1')?.textContent === t, A.nav[key])
      check(`${tag} ${route}: placeholder page (title, "not available yet" notice, aria-current)`, (await h1(page)) === A.nav[key] && (await page.locator('.admin-main .status-notice').textContent()).includes(A.comingSoon.body) && (await page.locator(`.admin-nav a[href="${route}"]`).getAttribute('aria-current')) === 'page' && (await page.title()).startsWith(A.nav[key]))
      check(`${tag} ${route}: no forms/inputs (nothing implemented)`, (await page.locator('.admin-main form, .admin-main input, .admin-main textarea, .admin-main button').count()) === 0)
    }
    check(`${tag} placeholder axe: 0 violations`, (await axeViolations(page)).length === 0, (await axeViolations(page)).join(' ; '))
    await goto(s, `${MOCK}/admin/unknown-page`)
    await page.waitForSelector('.admin-main h1')
    check(`${tag} unknown admin route → in-shell "not found" with a way back`, (await h1(page)) === A.notFound.title && (await page.locator('.admin-main a').getAttribute('href')) === '/admin')
    // admin has no business requests
    check(`${tag} admin makes no data requests beyond auth + is_admin`, s.mock.requests.every((r) => r.path.startsWith('/auth/v1/') || r.path === '/rest/v1/rpc/is_admin'), [...new Set(s.mock.requests.map((r) => r.path))].join(','))

    // view website link leaves the admin and removes noindex
    await page.locator('.admin-header__site').click()
    const wentPublic = await urlIs(page, `/${lang}`)
    await settle(page)
    check(`${tag} "view website" goes to /${lang} and removes the admin noindex`, wentPublic && (await page.locator('meta[name=robots]').count()) === 0)
    await page.goBack()
    // language switch inside the admin
    await page.waitForSelector('.admin-main h1')
    const other = lang === 'fr' ? 'en' : 'fr'
    await page.locator(`.admin-header .admin-lang button[lang=${other}]`).click()
    check(`${tag} admin language switch: shell re-renders in ${other} (lang/dir/h1/nav)`, (await page.evaluate(() => document.documentElement.lang)) === other && (await page.locator('.admin-nav .admin-nav__label').first().textContent()) === adminT[other].nav.dashboard)
    check(`${tag} admin language switch: still on the same route, still signed in`, (await hasDashboard(page)))
    check(`${tag} dashboard: no JS errors`, s.errors.length === 0, s.errors.join(' | '))
    await finish(s)
  })

  // ---- mobile / tablet shell
  await section(655, async () => {
    const s = await loggedInSession({ lang, width: 375 })
    const { page } = s
    await page.waitForSelector('.admin-main h1')
    check(`${tag} 375px: no horizontal overflow`, (await overflow(page)) <= 0, String(await overflow(page)))
    check(`${tag} 375px: hamburger visible, sidebar hidden from layout AND accessibility tree`, (await page.locator('.admin-toggle').isVisible()) && !(await page.locator('.admin-sidebar').isVisible()))
    check(`${tag} 375px: toggle is ≥44px and labelled`, (await page.locator('.admin-toggle').boundingBox()).width >= 44 && (await page.locator('.admin-toggle').getAttribute('aria-label')) === pubT[lang].common.openMenu && (await page.locator('.admin-toggle').getAttribute('aria-expanded')) === 'false')
    check(`${tag} 375px: logout stays reachable in the header`, await page.getByRole('button', { name: A.header.logout }).isVisible())
    check(`${tag} 375px: header account block hidden (it lives in the drawer)`, !(await page.locator('.admin-header .admin-account').isVisible()))
    await page.locator('.admin-toggle').click()
    await page.waitForTimeout(350)
    check(`${tag} 375px: opening the drawer shows it, sets aria-expanded, moves focus inside`, (await page.locator('.admin-sidebar').isVisible()) && (await page.locator('.admin-toggle').getAttribute('aria-expanded')) === 'true' && (await page.evaluate(() => !!document.activeElement?.closest('.admin-sidebar'))))
    const dbox = await page.locator('.admin-sidebar').boundingBox()
    if (lang === 'ar') check(`${tag} 375px: drawer slides in from the RIGHT (RTL)`, dbox.x > 0 && Math.abs(dbox.x + dbox.width - 375) <= 1, JSON.stringify(dbox))
    else check(`${tag} 375px: drawer slides in from the LEFT (LTR)`, Math.abs(dbox.x) <= 1 && dbox.width < 375, JSON.stringify(dbox))
    check(`${tag} 375px: drawer contains account email, language switcher, view-site link`, (await page.locator('.admin-sidebar .admin-account__email').isVisible()) && (await page.locator('.admin-sidebar .admin-lang').isVisible()) && (await page.locator('.admin-sidebar__site').isVisible()))
    check(`${tag} 375px: backdrop shown`, (await page.locator('.admin-backdrop').count()) === 1)
    await shot(page, `${lang}-drawer-375`)
    check(`${tag} 375px: dashboard + open drawer axe: 0 violations`, (await axeViolations(page)).length === 0, (await axeViolations(page)).join(' ; '))
    await page.keyboard.press('Escape')
    await page.waitForTimeout(350)
    check(`${tag} 375px: Escape closes the drawer and returns focus to the toggle`, !(await page.locator('.admin-sidebar').isVisible()) && (await page.evaluate(() => document.activeElement?.classList.contains('admin-toggle'))))
    await page.locator('.admin-toggle').click()
    await page.waitForTimeout(300)
    await page.locator('.admin-backdrop').click({ position: { x: lang === 'ar' ? 20 : 355, y: 400 } })
    await page.waitForTimeout(350)
    check(`${tag} 375px: clicking the backdrop closes the drawer`, !(await page.locator('.admin-sidebar').isVisible()))
    await page.locator('.admin-toggle').click()
    await page.waitForTimeout(300)
    await page.locator('.admin-nav a[href="/admin/portfolio"]').click()
    await page.waitForSelector('.admin-main h1')
    await page.waitForTimeout(350)
    check(`${tag} 375px: choosing a nav link navigates and closes the drawer`, new URL(page.url()).pathname === '/admin/portfolio' && !(await page.locator('.admin-sidebar').isVisible()))
    await page.locator('.admin-toggle').click()
    await page.waitForTimeout(300)
    await page.goBack()
    await page.waitForTimeout(400)
    check(`${tag} 375px: browser Back closes an open drawer`, new URL(page.url()).pathname === '/admin' && !(await page.locator('.admin-sidebar').isVisible()))
    // language change inside the drawer
    await page.locator('.admin-toggle').click()
    await page.waitForTimeout(300)
    const alt = lang === 'ar' ? 'fr' : 'ar'
    await page.locator(`.admin-sidebar .admin-lang button[lang=${alt}]`).click()
    check(`${tag} 375px: language switch from the drawer flips direction`, (await page.evaluate(() => document.documentElement.dir)) === DIR[alt])
    await page.keyboard.press('Escape')
    // logout from the mobile header
    await page.getByRole('button', { name: adminT[alt].header.logout }).click()
    check(`${tag} 375px: logout from the mobile header works`, await urlIs(page, '/admin/login'))
    check(`${tag} 375px: no JS errors`, s.errors.length === 0, s.errors.join(' | '))
    await finish(s)
  })
  await section(706, async () => {
    const s = await loggedInSession({ lang, width: 768 })
    await s.page.waitForSelector('.admin-main h1')
    check(`${tag} 768px: no overflow; hamburger visible; header shows account + language`, (await overflow(s.page)) <= 0 && (await s.page.locator('.admin-toggle').isVisible()) && (await s.page.locator('.admin-header .admin-account').isVisible()) && (await s.page.locator('.admin-header .admin-lang').isVisible()))
    check(`${tag} 768px: dashboard cards in 2 columns`, (await s.page.locator('.admin-card').evaluateAll((els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().top))).size)) === 1)
    await shot(s.page, `${lang}-dashboard-768`)
    check(`${tag} 768px axe: 0 violations`, (await axeViolations(s.page)).length === 0, (await axeViolations(s.page)).join(' ; '))
    for (const route of ['/admin/portfolio', '/admin/content', '/admin/zzz']) {
      await goto(s, `${MOCK}${route}`)
      await s.page.waitForSelector('.admin-main h1')
      check(`${tag} 768px ${route}: no overflow`, (await overflow(s.page)) <= 0)
    }
    await finish(s)
  })
  await section(720, async () => {
    // 1280 overflow on all routes, verify error screen a11y
    const s = await loggedInSession({ lang, width: 1280 })
    for (const route of ['/admin', '/admin/portfolio', '/admin/content']) {
      await goto(s, `${MOCK}${route}`)
      await s.page.waitForSelector('.admin-main h1')
      check(`${tag} 1280px ${route}: no overflow`, (await overflow(s.page)) <= 0)
    }
    s.mock.rpcMode = 'server'
    await s.page.reload()
    await s.page.waitForSelector('[role=alert] h1').catch(() => undefined)
    check(`${tag} verify-error screen: translated title/body/buttons`, (await s.page.locator('[role=alert] h1').textContent()) === A.verifyError.title && (await s.page.locator('[role=alert] p').textContent()) === A.verifyError.body && (await s.page.locator('[role=alert] button').allTextContents()).join('|') === `${pubT[lang].common.retry}|${A.header.logout}`)
    check(`${tag} verify-error screen axe: 0 violations`, (await axeViolations(s.page)).length === 0, (await axeViolations(s.page)).join(' ; '))
    await finish(s)
  })
}

// ======================================================================================
// 11. Whole-run request audit
// ======================================================================================
await section(740, async () => {
  const paths = new Set(everyRequest.map((r) => r.path))
  const allowed = (p) => ['/auth/v1/token', '/auth/v1/user', '/auth/v1/logout', '/rest/v1/rpc/is_admin'].includes(p) || /^\/rest\/v1\/(site_settings|services|categories|public_projects|public_project_images)$/.test(p)
  check('[audit] every request in the run hit an expected endpoint', [...paths].every(allowed), [...paths].filter((p) => !allowed(p)).join(','))
  check('[audit] sign-up / OTP / recover / admin-API endpoints were NEVER requested', ![...paths].some((p) => /signup|otp|recover|magiclink|\/admin\/users|invite/.test(p)))
  check('[audit] no request ever carried a service-role/secret key', everyRequest.every((r) => !/service_role|sb_secret_/.test(JSON.stringify(r.headers))))
  check('[audit] no direct table access to admin_users / projects / inquiries from the admin area', ![...paths].some((p) => /admin_users|\/projects$|project_images$|inquiries/.test(p)))
})

for (const server of servers) server.close()
await browser.close()
console.log(`Phase 6 browser tests (real Chromium, MOCKED Supabase): ${results.pass}/${results.pass + results.fail} checks passed`)
for (const failure of results.failures) console.log(`FAIL ${failure}`)
process.exit(results.fail ? 1 : 0)
