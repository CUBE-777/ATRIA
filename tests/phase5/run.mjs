/**
 * Phase 5 browser tests: real headless Chromium (Playwright) driving PRODUCTION builds of the app
 * against a MOCKED Supabase REST API (mock.mjs). Not part of package.json (same convention as phase4).
 *
 * Proves: UI behaviour of the contact form, honeypot, duplicate-submit guard, error mapping, service
 * pathway, WhatsApp/email CTA visibility, ar/fr/en + RTL/LTR, responsive layout, axe.
 * Does NOT prove: anything about a real Supabase project (RLS, the real flood guard, real PostgREST
 * error bodies, real CORS). See README.md.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { makeRunner, serve } from '../phase4/lib.mjs'
import { SERVICES_WITH_EXTRA, SETTINGS_BOTH, SETTINGS_EMPTY, installMock, newMock } from './mock.mjs'

const TOOLS = process.env.ATRIA_TOOLS
const DIST_MOCK = process.env.ATRIA_DIST_MOCK // built WITH VITE_SUPABASE_URL=https://mock.supabase.test
const DIST_PLAIN = process.env.ATRIA_DIST_PLAIN // built WITHOUT Supabase env
const SHOTS = process.env.ATRIA_SHOTS
if (!TOOLS || !DIST_MOCK || !DIST_PLAIN) throw new Error('Set ATRIA_TOOLS, ATRIA_DIST_MOCK, ATRIA_DIST_PLAIN (see README.md)')
const require = createRequire(path.join(TOOLS, 'x.js'))
const { chromium } = require('playwright')
const esbuild = require('esbuild')
const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })

// Real locale strings (bundled from the source) so expectations follow the shipped copy.
const root = path.resolve(import.meta.dirname, '../..')
const loc = {}
for (const lang of ['ar', 'fr', 'en']) {
  const out = path.join(TOOLS, `locale-${lang}.mjs`)
  await esbuild.build({ entryPoints: [path.join(root, `src/i18n/locales/${lang}.ts`)], bundle: true, format: 'esm', outfile: out, logLevel: 'error' })
  loc[lang] = (await import(pathToFileURL(out).href))[lang]
}

const { results, check } = makeRunner()
const LANGS = (process.env.ATRIA_LANGS ?? 'ar,fr,en').split(',')
const DIR = { ar: 'rtl', fr: 'ltr', en: 'ltr' }
const SLUGS = ['design-branding', 'printing-solutions', 'web-ecommerce', 'business-digitalization', 'media-marketing']

const servers = [await serve(DIST_MOCK, 4811), await serve(DIST_PLAIN, 4812)]
const MOCK = 'http://localhost:4811'
const PLAIN = 'http://localhost:4812'
const browser = await chromium.launch()

async function open(url, { width = 1280, mock = newMock(), network = true, reducedMotion } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, ...(reducedMotion ? { reducedMotion } : {}) })
  if (network) await installMock(context, mock)
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !msg.text().includes('Failed to load resource')) errors.push(msg.text())
  })
  const requested = []
  page.on('request', (request) => requested.push(request.url()))
  await page.goto(url)
  return { page, context, mock, errors, requested }
}
/** Waits until the settings request was answered (so CTA visibility is final), then lets React render. */
async function settled(page, mock) {
  await page.waitForSelector('main h1')
  for (let i = 0; i < 40 && !mock.requests.some((r) => r.path.endsWith('site_settings')); i++) await page.waitForTimeout(50)
  await page.waitForTimeout(250)
}
async function openContact(lang, query = '', opts = {}) {
  const session = await open(`${MOCK}/${lang}/contact${query}`, opts)
  await settled(session.page, session.mock)
  return session
}
const fillValid = async (page, v = {}) => {
  await page.fill('input[name=name]', v.name ?? 'Amal Test')
  await page.fill('input[name=email]', v.email ?? 'amal@example.test')
  if (v.phone !== undefined) await page.fill('input[name=phone]', v.phone)
  await page.fill('textarea[name=message]', v.message ?? 'Hello, this is a test message.')
}
const fillTrap = (page, value) =>
  page.evaluate((val) => {
    const el = document.querySelector('input[name=website]')
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, val)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  }, value)
const submitBtn = (page) => page.locator('.contact-form button[type=submit]')
const errText = (page, name) => page.locator(`input[name=${name}], textarea[name=${name}]`).evaluate((el) => {
  const id = el.getAttribute('aria-describedby')
  return id ? document.getElementById(id)?.textContent : null
})
const axeViolations = async (page) => {
  await page.evaluate(axeSource)
  return page.evaluate(async () => (await window.axe.run(document)).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`))
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true }) }
const close = (s) => s.context.close()

// ======================================================================================
// 0. Lazy-loading boundary (static check of the production build)
// ======================================================================================
{
  const assets = fs.readdirSync(path.join(DIST_MOCK, 'assets'))
  const main = fs.readFileSync(path.join(DIST_MOCK, 'assets', assets.find((f) => /^index-.*\.js$/.test(f))), 'utf8')
  // Phase 6: the Supabase client moved into a shared `client-*.js` chunk (used by both `data` and the admin chunk).
  const data = assets.filter((f) => /^(data|client)-.*\.js$/.test(f)).map((f) => fs.readFileSync(path.join(DIST_MOCK, 'assets', f), 'utf8')).join('\n')
  check('lazy: main bundle has no PostgREST/Supabase client code', !/supabase-js|x-client-info|postgrest|rest\/v1/i.test(main))
  check('lazy: data chunk holds the Supabase client and the inquiries insert', /supabase-js|x-client-info/i.test(data) && data.includes('inquiries'))
  const everything = assets.filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(DIST_MOCK, 'assets', f), 'utf8')).join('\n')
  check('secrets: no JWT-like token or sb_secret_ key literal in the built JS', !/eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}/.test(everything) && !/sb_secret_[A-Za-z0-9]{10,}/.test(everything))
}

for (const lang of LANGS) {
  const t = loc[lang].contact
  const tag = `[${lang}]`

  // ====================================================================================
  // 1. Structure, a11y wiring, RTL/LTR
  // ====================================================================================
  {
    const s = await openContact(lang)
    const { page } = s
    check(`${tag} <html lang/dir>`, (await page.evaluate(() => [document.documentElement.lang, document.documentElement.dir].join())) === `${lang},${DIR[lang]}`)
    check(`${tag} one h1 with the translated title`, (await page.locator('main h1').count()) === 1 && (await page.locator('main h1').textContent()) === t.title)
    check(`${tag} document title`, (await page.title()) === loc[lang].seo.contact.title)
    for (const [name, label] of [['name', t.fields.name], ['email', t.fields.email], ['phone', t.fields.phone], ['service', t.fields.service], ['message', t.fields.message]]) {
      const text = await page.locator(`[name=${name}]`).evaluate((el) => document.querySelector(`label[for="${el.id}"]`)?.textContent ?? null)
      check(`${tag} label for ${name}`, !!text && text.startsWith(label), String(text))
    }
    check(`${tag} optional fields marked`, (await page.locator('label[for]:has(.field__optional)').count()) === 2)
    check(`${tag} required fields aria-required`, (await page.locator('[aria-required=true]').count()) === 3)
    check(`${tag} email/phone are ltr inputs with the right types`, (await page.locator('input[name=email][type=email][dir=ltr]').count()) === 1 && (await page.locator('input[name=phone][type=tel][dir=ltr]').count()) === 1)
    check(`${tag} autocomplete hints`, (await page.locator('input[name=name][autocomplete=name], input[name=email][autocomplete=email], input[name=phone][autocomplete=tel]').count()) === 3)
    check(`${tag} no hardcoded English on non-en page`, lang === 'en' || !(await page.locator('main').innerText()).match(/Send message|Full name/))
    check(`${tag} no console errors`, s.errors.length === 0, s.errors.join(' | '))
    // Language purity (the contact values in dir=ltr <bdi> are data, not copy).
    const text = await page.evaluate(() => {
      const clone = document.querySelector('main').cloneNode(true)
      clone.querySelectorAll('bdi[dir=ltr], select option:checked').forEach((n) => n.remove())
      return clone.innerText
    })
    if (lang === 'ar') check(`${tag} purity: no Latin letters`, !/[A-Za-z]/.test(text.replace(/ATRIA/g, '')), text.match(/[A-Za-z]+/g)?.join(','))
    else check(`${tag} purity: no Arabic letters`, !/[\u0600-\u06FF]/.test(text))
    // Honeypot is invisible to people and assistive tech.
    const trap = await page.locator('.field--trap').evaluate((el) => ({ hidden: el.getAttribute('aria-hidden'), box: el.getBoundingClientRect().toJSON(), input: { tab: el.querySelector('input').tabIndex, ac: el.querySelector('input').autocomplete, name: el.querySelector('input').name } }))
    check(`${tag} honeypot aria-hidden, tabindex -1, autocomplete off`, trap.hidden === 'true' && trap.input.tab === -1 && trap.input.ac === 'off')
    check(`${tag} honeypot is off-screen`, trap.box.right < 0 || trap.box.left > 5000, JSON.stringify(trap.box))
    check(`${tag} honeypot label is translated`, (await page.locator('.field--trap label').textContent()) === t.honeypotLabel)
    // Keyboard order: name → email → phone → service → message → submit (honeypot skipped).
    await page.focus('input[name=name]')
    const order = []
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab')
      order.push(await page.evaluate(() => document.activeElement.name || document.activeElement.type))
    }
    check(`${tag} Tab order skips the honeypot`, order.join() === 'email,phone,service,message,submit', order.join())
    check(`${tag} no horizontal overflow`, (await overflow(page)) <= 0)
    await close(s)
  }

  // ====================================================================================
  // 2. Validation (client side, no request sent)
  // ====================================================================================
  {
    const s = await openContact(lang)
    const { page, mock } = s
    await submitBtn(page).click()
    check(`${tag} empty submit: name/email/message errors`, (await errText(page, 'name')) === t.errors.nameRequired && (await errText(page, 'email')) === t.errors.emailRequired && (await errText(page, 'message')) === t.errors.messageRequired)
    check(`${tag} empty submit: phone has no error`, (await errText(page, 'phone')) === null)
    check(`${tag} empty submit: aria-invalid on 3 fields`, (await page.locator('[aria-invalid=true]').count()) === 3)
    check(`${tag} empty submit: focus on first invalid (name)`, (await page.evaluate(() => document.activeElement.name)) === 'name')
    check(`${tag} empty submit: nothing sent`, mock.inquiries.length === 0)
    await shot(page, `contact-errors-${lang}`)
    check(`${tag} axe: 0 violations with errors shown`, (await axeViolations(page)).length === 0, (await axeViolations(page)).join(' ; '))
    // Errors clear as soon as they are fixed.
    await page.fill('input[name=name]', 'A')
    check(`${tag} name error clears on typing`, (await errText(page, 'name')) === null && (await page.locator('input[name=name][aria-invalid=true]').count()) === 0)
    // Invalid email / phone.
    await page.fill('input[name=email]', 'not-an-email')
    await page.fill('input[name=phone]', 'abc')
    await page.fill('textarea[name=message]', 'm')
    await submitBtn(page).click()
    check(`${tag} invalid email message`, (await errText(page, 'email')) === t.errors.emailInvalid)
    check(`${tag} invalid phone message`, (await errText(page, 'phone')) === t.errors.phoneInvalid)
    check(`${tag} invalid: focus on first invalid (email)`, (await page.evaluate(() => document.activeElement.name)) === 'email')
    check(`${tag} invalid: nothing sent`, mock.inquiries.length === 0)
    await page.fill('input[name=email]', 'a@b')
    await submitBtn(page).click()
    check(`${tag} "a@b" (no dot) rejected`, (await errText(page, 'email')) === t.errors.emailInvalid)
    await page.fill('input[name=email]', 'ok@example.test')
    await page.fill('input[name=phone]', '')
    await submitBtn(page).click()
    await page.waitForSelector('.form-success')
    check(`${tag} valid after fixes → exactly one request`, mock.inquiries.length === 1)
    await close(s)
  }

  // ====================================================================================
  // 3. Successful submission (request shape, success state, reset)
  // ====================================================================================
  {
    const s = await openContact(lang)
    const { page, mock } = s
    await page.selectOption('select[name=service]', 'web-ecommerce')
    await fillValid(page, { name: '  Amal Test  ', phone: '+212 6 12 34 56 78', message: ' Hello there ' })
    await submitBtn(page).click()
    await page.waitForSelector('.form-success')
    const sent = mock.inquiries[0]
    check(`${tag} one POST`, mock.inquiries.length === 1)
    check(`${tag} body is trimmed and uses the DB column names`, JSON.stringify(Object.keys(sent.body).sort()) === '["email","lang","message","name","phone","service_key"]' && sent.body.name === 'Amal Test' && sent.body.message === 'Hello there' && sent.body.phone === '+212 6 12 34 56 78', JSON.stringify(sent.body))
    check(`${tag} body: service_key = slug, lang = current language`, sent.body.service_key === 'web-ecommerce' && sent.body.lang === lang)
    check(`${tag} no honeypot field / no id / no status / no created_at sent`, !('website' in sent.body) && !('id' in sent.body) && !('status' in sent.body) && !('created_at' in sent.body))
    const prefer = sent.headers['prefer'] ?? ''
    check(`${tag} insert does not ask for the row back (no RETURNING)`, !prefer.includes('representation') && !/[?&]select=/.test(sent.search), `prefer=${prefer} search=${sent.search}`)
    check(`${tag} only the anon key is used`, (sent.headers['apikey'] ?? '') === 'mock-anon-key' && !/service_role/.test(JSON.stringify(sent.headers)))
    check(`${tag} success message translated`, (await page.locator('.form-success').innerText()).includes(t.success.title) && (await page.locator('.form-success').innerText()).includes(t.success.body))
    check(`${tag} success is a status region and receives focus`, (await page.evaluate(() => document.activeElement.classList.contains('form-success'))) && (await page.locator('.form-success[role=status]').count()) === 1)
    check(`${tag} form is gone after success`, (await page.locator('.contact-form').count()) === 0)
    await shot(page, `contact-success-${lang}`)
    check(`${tag} axe: 0 violations on success`, (await axeViolations(page)).length === 0, (await axeViolations(page)).join(' ; '))
    // Another message: fresh, empty form (service back to default), second request possible.
    await page.getByRole('button', { name: t.success.another }).click()
    check(`${tag} "send another" resets fields`, (await page.inputValue('input[name=name]')) === '' && (await page.inputValue('textarea[name=message]')) === '' && (await page.inputValue('select[name=service]')) === '')
    await fillValid(page)
    await submitBtn(page).click()
    await page.waitForSelector('.form-success')
    check(`${tag} second submission allowed after reset (2 requests total)`, mock.inquiries.length === 2 && mock.inquiries[1].body.phone === null && mock.inquiries[1].body.service_key === null, JSON.stringify(mock.inquiries[1]?.body))
    check(`${tag} no console errors`, s.errors.length === 0, s.errors.join(' | '))
    await close(s)
  }

  // ====================================================================================
  // 4. Duplicate-submission prevention
  // ====================================================================================
  {
    const mock = newMock()
    mock.inquiryDelayMs = 900
    const s = await openContact(lang, '', { mock })
    const { page } = s
    await fillValid(page)
    // Same-tick burst: 3× requestSubmit + 2× click (bypasses the disabled attribute on purpose).
    await page.evaluate(() => {
      const form = document.querySelector('.contact-form')
      const button = form.querySelector('button[type=submit]')
      form.requestSubmit(); form.requestSubmit(); form.requestSubmit(); button.click(); button.click()
    })
    await page.waitForTimeout(150)
    check(`${tag} while sending: button disabled + busy label`, (await submitBtn(page).isDisabled()) && (await submitBtn(page).textContent()) === t.sending && (await page.locator('.contact-form[aria-busy=true]').count()) === 1)
    check(`${tag} while sending: live region announces sending`, (await page.locator('p[role=status].sr-only').textContent()) === t.sending)
    await page.keyboard.press('Enter') // focus is on the (disabled) button/body: must not create a request
    await page.waitForSelector('.form-success', { timeout: 5000 })
    await page.waitForTimeout(300)
    check(`${tag} burst of submits → exactly ONE request`, mock.inquiries.length === 1, `got ${mock.inquiries.length}`)
    await close(s)

    // Keyboard double Enter inside a text field.
    const mock2 = newMock()
    mock2.inquiryDelayMs = 700
    const s2 = await openContact(lang, '', { mock: mock2 })
    await fillValid(s2.page)
    await s2.page.focus('input[name=name]')
    await s2.page.keyboard.press('Enter')
    await s2.page.keyboard.press('Enter')
    await s2.page.waitForSelector('.form-success', { timeout: 5000 })
    await s2.page.waitForTimeout(200)
    check(`${tag} double Enter in a field → exactly ONE request`, mock2.inquiries.length === 1, `got ${mock2.inquiries.length}`)
    await close(s2)
  }

  // ====================================================================================
  // 5. Honeypot
  // ====================================================================================
  {
    const s = await openContact(lang)
    const { page, mock } = s
    await fillValid(page)
    await fillTrap(page, 'http://spam.example')
    await submitBtn(page).click()
    await page.waitForSelector('.form-success')
    check(`${tag} honeypot filled → NO request is made`, mock.inquiries.length === 0 && !mock.requests.some((r) => r.path.endsWith('/inquiries')))
    check(`${tag} honeypot filled → bot sees the normal success message (no tell)`, (await page.locator('.form-success').innerText()).includes(t.success.body))
    await close(s)
    // Honeypot does not bypass validation (still validated first).
    const s2 = await openContact(lang)
    await fillTrap(s2.page, 'x')
    await submitBtn(s2.page).click()
    check(`${tag} honeypot + empty form → validation errors, no success`, (await s2.page.locator('.form-success').count()) === 0 && (await s2.page.locator('[aria-invalid=true]').count()) === 3)
    await close(s2)
  }

  // ====================================================================================
  // 6. API errors and network failure
  // ====================================================================================
  for (const [mode, key] of [['invalid', 'invalid'], ['rate', 'rateLimited'], ['server', 'server'], ['abort', 'network']]) {
    const mock = newMock()
    mock.inquiryMode = mode
    const s = await openContact(lang, '?service=media-marketing', { mock })
    const { page } = s
    await fillValid(page, { phone: '0612345678' })
    await submitBtn(page).click()
    await page.waitForSelector('.form-alert')
    const alert = await page.locator('.form-alert').innerText()
    check(`${tag} ${mode}: alert with the specific translated message`, alert.includes(t.submitError.title) && alert.includes(t.submitError[key]), alert)
    check(`${tag} ${mode}: alert has role=alert, no success shown`, (await page.locator('.form-alert[role=alert]').count()) === 1 && (await page.locator('.form-success').count()) === 0)
    check(`${tag} ${mode}: points to WhatsApp/email options (they are configured)`, alert.includes(t.submitError.alternatives))
    check(`${tag} ${mode}: values preserved`, (await page.inputValue('input[name=name]')) === 'Amal Test' && (await page.inputValue('input[name=phone]')) === '0612345678' && (await page.inputValue('select[name=service]')) === 'media-marketing')
    check(`${tag} ${mode}: button usable again`, !(await submitBtn(page).isDisabled()) && (await submitBtn(page).textContent()) === t.submit)
    check(`${tag} ${mode}: exactly one request so far`, mock.inquiries.length === 1)
    if (mode === 'rate') {
      // Recovery: retry works once the server accepts.
      mock.inquiryMode = 'ok'
      await submitBtn(page).click()
      await page.waitForSelector('.form-success')
      check(`${tag} rate: retry after the error succeeds (2 requests)`, mock.inquiries.length === 2)
    }
    if (mode === 'abort') {
      check(`${tag} network: axe 0 violations with alert`, (await axeViolations(page)).length === 0, (await axeViolations(page)).join(' ; '))
      await shot(page, `contact-network-error-${lang}`)
    }
    check(`${tag} ${mode}: no uncaught errors`, s.errors.length === 0, s.errors.join(' | '))
    await close(s)
  }
  {
    // The alert does not mention WhatsApp/email when none is configured.
    const mock = newMock()
    mock.settings = SETTINGS_EMPTY
    mock.inquiryMode = 'server'
    const s = await openContact(lang, '', { mock })
    await fillValid(s.page)
    await submitBtn(s.page).click()
    await s.page.waitForSelector('.form-alert')
    check(`${tag} error without channels: no "other options" hint`, !(await s.page.locator('.form-alert').innerText()).includes(t.submitError.alternatives))
    await close(s)
  }

  // ====================================================================================
  // 7. Service pathway
  // ====================================================================================
  {
    const s = await open(`${MOCK}/${lang}/services`)
    await settled(s.page, s.mock)
    const links = await s.page.locator('main a.btn--ghost[href*="/contact"]').evaluateAll((els) => els.map((e) => e.getAttribute('href')))
    check(`${tag} services page: 5 inquiry links, one per service, language kept`, links.length === 5 && links.join() === SLUGS.map((slug) => `/${lang}/contact?service=${slug}`).join(), links.join())
    await s.page.locator('main a.btn--ghost[href*="/contact"]').nth(2).click()
    await s.page.waitForSelector('form.contact-form')
    check(`${tag} click-through lands on contact with the service preselected`, new URL(s.page.url()).pathname === `/${lang}/contact` && (await s.page.inputValue('select[name=service]')) === 'web-ecommerce', s.page.url())
    const selectedText = await s.page.locator('select[name=service] option:checked').textContent()
    check(`${tag} preselected option shows the translated service name`, selectedText === loc[lang].serviceNames.web, selectedText)
    await fillValid(s.page)
    await submitBtn(s.page).click()
    await s.page.waitForSelector('.form-success')
    check(`${tag} submission after click-through stores service_key + lang`, s.mock.inquiries[0].body.service_key === 'web-ecommerce' && s.mock.inquiries[0].body.lang === lang)
    await close(s)
  }
  {
    const s = await openContact(lang, '?service=printing-solutions')
    const { page } = s
    const opts = await page.locator('select[name=service] option').evaluateAll((els) => els.map((e) => e.value))
    check(`${tag} select: default + 5 services, slugs as values`, opts.join() === ['', ...SLUGS].join(), opts.join())
    check(`${tag} select: default option is the translated "not sure"`, (await page.locator('select[name=service] option').first().textContent()) === t.servicePlaceholder)
    check(`${tag} ?service= preselects`, (await page.inputValue('select[name=service]')) === 'printing-solutions')
    await page.selectOption('select[name=service]', 'design-branding')
    check(`${tag} the visitor's own choice wins`, (await page.inputValue('select[name=service]')) === 'design-branding')
    // Language switch keeps the query string and the (own) choice; labels are re-translated.
    const other = LANGS.find((l) => l !== lang)
    await page.locator(`.nav-desktop .lang-switcher a[lang=${other}]`).click()
    await page.waitForFunction((l) => document.documentElement.lang === l, other)
    const u = new URL(page.url())
    check(`${tag}→${other} switch keeps /contact and ?service=`, u.pathname === `/${other}/contact` && u.searchParams.get('service') === 'printing-solutions', page.url())
    check(`${tag}→${other} switch keeps the visitor's choice and re-translates the option`, (await page.inputValue('select[name=service]')) === 'design-branding' && (await page.locator('select[name=service] option:checked').textContent()) === loc[other].serviceNames.design)
    await close(s)
    for (const bad of ['?service=nope', '?service=WEB-ECOMMERCE', '?service=%3Cscript%3E', '?service=', '?service=web-ecommerce&service=x']) {
      const b = await openContact(lang, bad)
      const value = await b.page.inputValue('select[name=service]')
      check(`${tag} bad param ${bad} → not preselected (or first valid)`, value === '' || (bad.includes('web-ecommerce') && value === 'web-ecommerce'), value)
      await close(b)
    }
  }
  {
    // A published service from the database is offered and can be preselected (loaded asynchronously).
    const mock = newMock()
    mock.services = SERVICES_WITH_EXTRA
    const s = await openContact(lang, '?service=custom-extra', { mock })
    const opts = await s.page.locator('select[name=service] option').evaluateAll((els) => els.map((e) => [e.value, e.textContent]))
    check(`${tag} DB-published service appended with its localized title`, opts.length === 7 && opts[6][0] === 'custom-extra' && opts[6][1] === SERVICES_WITH_EXTRA[0].title[lang], JSON.stringify(opts[6]))
    check(`${tag} DB service preselected once loaded`, (await s.page.inputValue('select[name=service]')) === 'custom-extra')
    await close(s)
  }

  // ====================================================================================
  // 8. WhatsApp / email CTAs
  // ====================================================================================
  {
    const s = await openContact(lang)
    const { page } = s
    const wa = page.locator('.contact-layout__channels a[href^="https://wa.me/"]')
    const mail = page.locator('.contact-layout__channels a[href^="mailto:"]')
    check(`${tag} both CTAs visible when both settings are set`, (await wa.count()) === 1 && (await mail.count()) === 1)
    check(`${tag} WhatsApp: exact wa.me URL (digits only), new tab, noopener noreferrer`, (await wa.getAttribute('href')) === 'https://wa.me/212612345678' && (await wa.getAttribute('target')) === '_blank' && (await wa.getAttribute('rel')) === 'noopener noreferrer')
    check(`${tag} email: exact mailto`, (await mail.getAttribute('href')) === 'mailto:hello@example.test' && (await mail.getAttribute('target')) === null)
    const waText = await wa.innerText()
    check(`${tag} WhatsApp: translated label, number shown LTR, new-tab hint for AT`, waText.includes(loc[lang].contact.whatsappLabel) && waText.includes('+212612345678') && (await wa.locator('bdi[dir=ltr]').count()) === 1 && (await wa.locator('.sr-only').textContent()) === loc[lang].common.opensInNewTab)
    check(`${tag} email: translated label + address shown LTR`, (await mail.innerText()).includes(loc[lang].contact.emailLabel) && (await mail.locator('bdi[dir=ltr]').textContent()) === 'hello@example.test')
    check(`${tag} channels list has an accessible name`, (await page.locator('.channels').first().getAttribute('aria-label')) === t.channelsHeading)
    check(`${tag} footer shows both too`, (await page.locator('.site-footer a[href="https://wa.me/212612345678"]').count()) === 1 && (await page.locator('.site-footer a[href="mailto:hello@example.test"]').count()) === 1)
    check(`${tag} tapping targets ≥ 44px tall`, (await wa.evaluate((el) => el.getBoundingClientRect().height)) >= 44)
    await shot(page, `contact-channels-${lang}`)
    check(`${tag} axe: 0 violations (default state with channels)`, (await axeViolations(page)).length === 0, (await axeViolations(page)).join(' ; '))
    await close(s)
  }
  for (const [label, settings, expectWa, expectMail] of [
    ['both null (seeded state)', SETTINGS_EMPTY, false, false],
    ['no rows at all', [], false, false],
    ['only WhatsApp', [{ key: 'contact_whatsapp', value: '+33 6 12 34 56 78' }, { key: 'contact_email', value: null }], true, false],
    ['only email', [{ key: 'contact_whatsapp', value: '' }, { key: 'contact_email', value: 'x@example.test' }], false, true],
    ['local WhatsApp number (no country code)', [{ key: 'contact_whatsapp', value: '0612345678' }, { key: 'contact_email', value: null }], false, false],
    ['malformed email / injection', [{ key: 'contact_whatsapp', value: null }, { key: 'contact_email', value: 'a@b.co?bcc=x@y.zz' }], false, false],
    ['wrong JSON types', [{ key: 'contact_whatsapp', value: { n: 1 } }, { key: 'contact_email', value: ['a@b.co'] }], false, false],
  ]) {
    const mock = newMock()
    mock.settings = settings
    const s = await openContact(lang, '', { mock })
    const sel = (scope) => `${scope} a[href^="https://wa.me/"]`
    const mailSel = (scope) => `${scope} a[href^="mailto:"]`
    const gotWa = (await s.page.locator(sel('body')).count()) > 0
    const gotMail = (await s.page.locator(mailSel('body')).count()) > 0
    check(`${tag} CTAs: ${label} → whatsapp ${expectWa ? 'shown' : 'hidden'}, email ${expectMail ? 'shown' : 'hidden'}`, gotWa === expectWa && gotMail === expectMail, `wa=${gotWa} mail=${gotMail}`)
    if (!expectWa && !expectMail) {
      check(`${tag} CTAs: ${label} → no channels panel/heading at all, form still shown`, (await s.page.locator('.contact-layout__channels, .channels').count()) === 0 && (await s.page.locator('form.contact-form').count()) === 1 && (await s.page.locator('.contact-layout--single').count()) === 1)
    }
    await close(s)
  }
  {
    const mock = newMock()
    mock.settingsStatus = 500
    const s = await openContact(lang, '', { mock })
    check(`${tag} settings request fails → CTAs hidden, form still works, no crash`, (await s.page.locator('a[href^="https://wa.me/"], a[href^="mailto:"]').count()) === 0 && (await s.page.locator('form.contact-form').count()) === 1 && s.errors.length === 0, s.errors.join(' | '))
    await fillValid(s.page)
    await submitBtn(s.page).click()
    await s.page.waitForSelector('.form-success')
    check(`${tag} …and the submission still goes through`, mock.inquiries.length === 1)
    await close(s)
  }

  // ====================================================================================
  // 9. Supabase NOT configured (plain build)
  // ====================================================================================
  {
    const s = await open(`${PLAIN}/${lang}/contact`, { network: false })
    await s.page.waitForSelector('main h1')
    await s.page.waitForTimeout(250)
    const note = await s.page.locator('main .status-notice').innerText()
    check(`${tag} unconfigured: form replaced by an honest, translated notice`, (await s.page.locator('form.contact-form').count()) === 0 && note.includes(t.unavailable.title) && note.includes(t.unavailable.body), note)
    check(`${tag} unconfigured: no CTAs invented`, (await s.page.locator('a[href^="https://wa.me/"], a[href^="mailto:"], a[href^="tel:"]').count()) === 0)
    check(`${tag} unconfigured: Supabase chunk never downloaded`, !s.requested.some((u) => /\/assets\/data-/.test(u)))
    check(`${tag} unconfigured: no console errors`, s.errors.length === 0, s.errors.join(' | '))
    await close(s)
  }

  // ====================================================================================
  // 10. Site-wide CTAs
  // ====================================================================================
  for (const route of ['', '/services', '/solutions', '/about', '/portfolio']) {
    const s = await open(`${MOCK}/${lang}${route}`)
    await settled(s.page, s.mock)
    const band = s.page.locator('main .cta-band a[href]')
    check(`${tag} ${route || '/'}: closing CTA links to /${lang}/contact`, (await band.count()) === 1 && (await band.getAttribute('href')) === `/${lang}/contact`)
    check(`${tag} ${route || '/'}: footer + header contact links keep the language`, (await s.page.locator(`header a[href="/${lang}/contact"], footer a[href="/${lang}/contact"]`).count()) >= 2)
    await close(s)
  }
  {
    const s = await openContact(lang)
    check(`${tag} contact page itself has no extra CTA band (no repeated calls to action)`, (await s.page.locator('.cta-band').count()) === 0)
    await close(s)
  }

  // ====================================================================================
  // 11. Responsive layout, RTL/LTR mirroring, reduced motion, axe
  // ====================================================================================
  for (const width of [375, 768, 1280]) {
    const s = await openContact(lang, '', { width })
    const { page } = s
    check(`${tag} ${width}px: no horizontal overflow`, (await overflow(page)) <= 0, String(await overflow(page)))
    const box = (sel) => page.locator(sel).evaluate((el) => el.getBoundingClientRect().toJSON())
    const form = await box('.contact-layout__form')
    const aside = await box('.contact-layout__channels')
    if (width >= 1024) {
      check(`${tag} ${width}px: two columns, ${DIR[lang]} order`, Math.abs(form.top - aside.top) < 40 && (lang === 'ar' ? form.left > aside.left : form.left < aside.left), JSON.stringify({ form: form.left, aside: aside.left }))
    } else {
      check(`${tag} ${width}px: single column (channels below the form)`, aside.top >= form.bottom - 1)
    }
    const inputs = await page.locator('.field input:not([name=website]), .field select, .field textarea').evaluateAll((els) => els.map((e) => [e.getBoundingClientRect().height, parseFloat(getComputedStyle(e).fontSize), e.getBoundingClientRect().right <= window.innerWidth]))
    check(`${tag} ${width}px: controls ≥44px high, ≥16px text, inside the viewport`, inputs.every(([h, f, inside]) => h >= 44 && f >= 16 && inside), JSON.stringify(inputs))
    if (width === 375) {
      await submitBtn(page).click()
      check(`${tag} 375px: no overflow with all errors shown`, (await overflow(page)) <= 0)
      await shot(page, `contact-375-${lang}`)
    }
    if (width === 1280) await shot(page, `contact-1280-${lang}`)
    await close(s)
  }
  {
    const s = await openContact(lang, '', { reducedMotion: 'reduce' })
    const dur = await submitBtn(s.page).evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration))
    check(`${tag} prefers-reduced-motion: button transitions ≈ 0`, dur <= 0.001, String(dur))
    await fillValid(s.page)
    await submitBtn(s.page).click()
    await s.page.waitForSelector('.form-success')
    check(`${tag} prefers-reduced-motion: flow still works`, s.mock.inquiries.length === 1)
    await close(s)
  }
  {
    const s = await openContact(lang)
    const v = await axeViolations(s.page)
    check(`${tag} axe (all rules incl. contrast): 0 violations on the empty form`, v.length === 0, v.join(' ; '))
    await close(s)
  }
}

// ======================================================================================
// 12. Requests: the page never reads inquiries and only touches the expected tables
// ======================================================================================
{
  const s = await openContact('en')
  await fillValid(s.page)
  await submitBtn(s.page).click()
  await s.page.waitForSelector('.form-success')
  const paths = [...new Set(s.mock.requests.map((r) => `${r.method} ${r.path}`))].sort()
  check('requests: only site_settings/services reads + one inquiries POST', paths.join('|') === 'GET /rest/v1/services|GET /rest/v1/site_settings|POST /rest/v1/inquiries', paths.join('|'))
  check('requests: no storage / auth / admin calls', !s.mock.requests.some((r) => /storage|auth|admin/.test(r.path)))
  await close(s)
}

await browser.close()
servers.forEach((server) => server.close())
console.log(`browser: ${results.pass} passed, ${results.fail} failed`)
for (const f of results.failures) console.log('FAIL', f)
process.exit(results.fail ? 1 : 0)
