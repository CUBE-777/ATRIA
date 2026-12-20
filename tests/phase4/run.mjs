/**
 * Phase 4 browser tests (real headless Chromium via Playwright + a MOCKED Supabase REST API).
 * NOT part of `npm test` and no dependency is added to package.json. See README.md in this folder.
 *
 * What this proves: UI behaviour for the Portfolio, details, gallery and Home featured block in
 * ar/fr/en. What it does NOT prove: anything about a real Supabase project, real RLS or real Storage.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { EXPECT } from './fixtures.mjs'
import { installMock, makeRunner, MOCK_ORIGIN, newMock, serve } from './lib.mjs'

const TOOLS = process.env.ATRIA_TOOLS
const DIST_MOCK = process.env.ATRIA_DIST_MOCK // build made WITH VITE_SUPABASE_URL=https://mock.supabase.test
const DIST_PLAIN = process.env.ATRIA_DIST_PLAIN // build made WITHOUT Supabase env
const SHOTS = process.env.ATRIA_SHOTS
if (!TOOLS || !DIST_MOCK || !DIST_PLAIN) throw new Error('Set ATRIA_TOOLS, ATRIA_DIST_MOCK, ATRIA_DIST_PLAIN (see README.md)')
const require = createRequire(path.join(TOOLS, 'x.js'))
const { chromium } = require('playwright')
const axeSource = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })

const { results, check } = makeRunner()
const LANGS = ['ar', 'fr', 'en']
const T = {
  portfolioTitle: { ar: 'الأعمال', fr: 'Portfolio', en: 'Portfolio' },
  all: { ar: 'الكل', fr: 'Tous', en: 'All' },
  unavailable: { ar: 'الصورة غير متاحة', fr: 'Image indisponible', en: 'Image unavailable' },
  notFound: { ar: 'الصفحة غير موجودة', fr: 'Page introuvable', en: 'Page not found' },
  featured: { ar: 'مشاريع مميزة', fr: 'Projets à la une', en: 'Featured projects' },
  empty: { ar: 'لم يتم نشر أي مشروع بعد.', fr: 'Aucun projet n’a encore été publié.', en: 'No projects have been published yet.' },
  errorPortfolio: { ar: 'تعذّر تحميل المشاريع', fr: 'Les projets n’ont pas pu être chargés', en: 'The projects could not be loaded' },
  retry: { ar: 'إعادة المحاولة', fr: 'Réessayer', en: 'Try again' },
  alpha: { ar: 'موقع ألفا', fr: 'Site Alpha', en: 'Alpha Site' },
  beta: { ar: 'هوية بيتا', fr: 'Identité Bêta', en: 'Beta Brand' },
  second: { ar: 'صورة ثانية', fr: 'Deuxième image', en: 'Second image' },
  first: { ar: 'صورة أولى', fr: 'Première image', en: 'First image' },
  web: { ar: 'مواقع ويب', fr: 'Sites web', en: 'Web' },
  loading: { ar: 'جارٍ التحميل…', fr: 'Chargement…', en: 'Loading…' },
}

const servers = [await serve(DIST_MOCK, 4801), await serve(DIST_PLAIN, 4802)]
const MOCK = 'http://localhost:4801'
const PLAIN = 'http://localhost:4802'
const browser = await chromium.launch()

async function open(url, { width = 1280, mock = newMock(), network = true, label = '' } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 } })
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
  return { page, context, mock, errors, requested, label }
}
const close = async (ctx) => ctx.context.close()

const visibleText = (page) =>
  page.evaluate(() => {
    const clone = document.body.cloneNode(true)
    clone.querySelectorAll('bdi,script,style,.lang-switcher').forEach((el) => el.remove())
    return clone.textContent.replace(/ATRIA Digital & Creative Studio/g, '').replace(/ATRIA/g, '')
  })

async function purity(page, lang, name) {
  const text = await visibleText(page)
  if (lang === 'ar') check(`${name}: no Latin letters in Arabic UI`, !/[A-Za-z]/.test(text), (text.match(/[A-Za-z]+/g) ?? []).slice(0, 5).join(','))
  else check(`${name}: no Arabic letters in ${lang} UI`, !/[\u0600-\u06FF]/.test(text))
}

async function htmlMeta(page, lang, name) {
  const meta = await page.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir, h1: document.querySelectorAll('h1').length, main: document.querySelectorAll('main').length }))
  check(`${name}: html lang`, meta.lang === lang)
  check(`${name}: html dir`, meta.dir === (lang === 'ar' ? 'rtl' : 'ltr'))
  check(`${name}: exactly one h1 and one main`, meta.h1 === 1 && meta.main === 1, JSON.stringify(meta))
}

/** Router updates run in a transition: poll instead of reading the DOM right after a click. */
async function settle(page, fn, arg) {
  try { await page.waitForFunction(fn, arg, { timeout: 3000 }) } catch { /* the check below reports it */ }
}
const cardsAre = (page, n) => settle(page, (count) => document.querySelectorAll('li.project-card').length === count, n)

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)

// ---------------------------------------------------------------- A. Portfolio listing & filters
for (const lang of LANGS) {
  const name = `portfolio/${lang}`
  const ctx = await open(`${MOCK}/${lang}/portfolio`)
  const { page, mock } = ctx
  await page.waitForSelector('li.project-card')
  await page.waitForLoadState('networkidle')
  await htmlMeta(page, lang, name)
  check(`${name}: title`, (await page.title()).startsWith(T.portfolioTitle[lang]), await page.title())
  check(`${name}: card count (published + titled in ${lang})`, (await page.locator('li.project-card').count()) === EXPECT.cards[lang], String(await page.locator('li.project-card').count()))
  check(`${name}: filter buttons`, (await page.locator('.filter-btn').count()) === EXPECT.filters[lang], String(await page.locator('.filter-btn').count()))
  const filterTexts = await page.locator('.filter-btn').allTextContents()
  check(`${name}: first filter is All`, filterTexts[0] === T.all[lang])
  check(`${name}: empty category hidden`, !filterTexts.some((x) => ['فارغة', 'Vide', 'Empty'].includes(x)))
  if (lang === 'fr') check(`${name}: category without fr name has no chip`, !filterTexts.includes('Print') && !filterTexts.includes('مطبوعات'))
  check(`${name}: All pressed by default`, (await page.locator('.filter-btn[aria-pressed="true"]').allTextContents()).join() === T.all[lang])
  // card content
  const card1 = page.locator('li.project-card').first()
  check(`${name}: card title`, (await card1.locator('h2').textContent()) === T.alpha[lang])
  check(`${name}: card link`, (await card1.locator('a.tile__link').getAttribute('href')) === `/${lang}/portfolio/alpha-site`)
  const cover = card1.locator('img')
  check(`${name}: cover = cover_image_id image`, (await cover.getAttribute('src')).endsWith('/p1/second.webp'))
  check(`${name}: cover lazy + async decode`, (await cover.getAttribute('loading')) === 'lazy' && (await cover.getAttribute('decoding')) === 'async')
  check(`${name}: cover alt localized`, (await cover.getAttribute('alt')) === T.second[lang])
  check(`${name}: cover uses PUBLIC bucket url`, (await cover.getAttribute('src')).includes('/storage/v1/object/public/project-media-public/'))
  check(`${name}: card shows category`, (await card1.locator('.project-card__category').textContent()) === T.web[lang])
  const card2 = page.locator('li.project-card').nth(1)
  check(`${name}: project without image -> neutral block`, (await card2.locator('.project-card__empty').count()) === 1 && (await card2.locator('img').count()) === 0)
  const card3 = page.locator('li.project-card', { hasText: lang === 'ar' ? 'مطبوعات غاما' : lang === 'fr' ? 'Impression Gamma' : 'Gamma Print' })
  await card3.locator('.media-fallback').waitFor()
  check(`${name}: broken image -> placeholder text`, (await card3.locator('.media-fallback').textContent()) === T.unavailable[lang])
  const cardDelta = page.locator('li.project-card', { hasText: lang === 'ar' ? 'ويب دلتا' : lang === 'fr' ? 'Web Delta' : 'Delta Web' })
  check(`${name}: image without alt falls back to title`, (await cardDelta.locator('img').getAttribute('alt')) === (lang === 'ar' ? 'ويب دلتا' : lang === 'fr' ? 'Web Delta' : 'Delta Web'))
  // filtering
  await page.locator('.filter-btn', { hasText: T.web[lang] }).click()
  await cardsAre(page, EXPECT.webCards[lang])
  check(`${name}: filter Web card count`, (await page.locator('li.project-card').count()) === EXPECT.webCards[lang])
  check(`${name}: filter writes ?category=web`, page.url().endsWith('?category=web'))
  check(`${name}: filter aria-pressed`, (await page.locator('.filter-btn[aria-pressed="true"]').allTextContents()).join() === T.web[lang])
  // language switch keeps the filter and route
  const other = LANGS.find((code) => code !== lang)
  await page.locator(`.nav-desktop .lang-switcher a[hreflang="${other}"]`).click()
  await page.waitForSelector('li.project-card')
  await cardsAre(page, EXPECT.webCards[other])
  check(`${name}: language switch keeps route + filter`, page.url().endsWith(`/${other}/portfolio?category=web`), page.url())
  check(`${name}: switched page filter applied`, (await page.locator('li.project-card').count()) === EXPECT.webCards[other])
  await page.locator('.filter-btn', { hasText: T.all[other] }).click()
  await cardsAre(page, EXPECT.cards[other])
  check(`${name}: All removes the param`, !page.url().includes('category'))
  check(`${name}: all projects again`, (await page.locator('li.project-card').count()) === EXPECT.cards[other])
  // only the public API surface is used
  const paths = mock.requests.map((r) => r.path)
  check(`${name}: no direct table access (projects/project_images)`, !paths.some((p) => /\/rest\/v1\/(projects|project_images)$/.test(p)), paths.join(' '))
  check(`${name}: never requests the private bucket`, !mock.requests.some((r) => r.path.includes('project-media-private')))
  check(`${name}: no console/page errors`, ctx.errors.length === 0, ctx.errors.join(' | '))
  await purity(page, other, `${name}->${other}`)
  await close(ctx)

  const reload = await open(`${MOCK}/${lang}/portfolio?category=web`)
  await reload.page.waitForSelector('li.project-card')
  check(`${name}: deep link ?category=web applies`, (await reload.page.locator('li.project-card').count()) === EXPECT.webCards[lang])
  await reload.page.goto(`${MOCK}/${lang}/portfolio?category=nope`)
  await reload.page.waitForSelector('li.project-card')
  check(`${name}: unknown category -> All`, (await reload.page.locator('li.project-card').count()) === EXPECT.cards[lang])
  await reload.page.goto(`${MOCK}/${lang}/portfolio?category=empty`)
  await reload.page.waitForSelector('li.project-card')
  check(`${name}: empty category slug -> All`, (await reload.page.locator('li.project-card').count()) === EXPECT.cards[lang])
  await purity(reload.page, lang, name)
  await close(reload)
}

// ---------------------------------------------------------------- B. Project details
for (const lang of LANGS) {
  const name = `details/${lang}`
  const ctx = await open(`${MOCK}/${lang}/portfolio/alpha-site`)
  const { page, mock } = ctx
  await page.waitForSelector('.gallery img, .media-fallback')
  await page.waitForLoadState('networkidle')
  await htmlMeta(page, lang, name)
  check(`${name}: h1 is the localized title`, (await page.locator('h1').textContent()) === T.alpha[lang])
  check(`${name}: document title`, (await page.title()).startsWith(T.alpha[lang]), await page.title())
  const canonical = await page.locator('link[rel=canonical]').getAttribute('href')
  check(`${name}: canonical`, canonical === `${MOCK}/${lang}/portfolio/alpha-site`, canonical)
  check(`${name}: 4 hreflang`, (await page.locator('link[rel=alternate][hreflang]').count()) === 4)
  const description = await page.locator('meta[name=description]').getAttribute('content')
  check(`${name}: meta description = first paragraph`, description === { ar: 'وصف الفقرة الأولى.', fr: 'Description premier paragraphe.', en: 'Description first paragraph.' }[lang], description)
  check(`${name}: category shown`, (await page.locator('.project-header__category').textContent()) === T.web[lang])
  check(`${name}: 2 description paragraphs`, (await page.locator('.project-details__main .project-block').first().locator('p').count()) === 2)
  check(`${name}: challenge + solution + deliverables blocks`, (await page.locator('.project-block').count()) === 4)
  check(`${name}: deliverables list`, (await page.locator('.project-block li').count()) === 2)
  check(`${name}: technologies`, (await page.locator('.project-meta .chip').allTextContents()).join() === 'React,Vite')
  check(`${name}: client shown (exposed by the view)`, (await page.locator('.project-meta').textContent()).includes('Test Client'))
  const link = page.locator('.project-details__side a[href^="http"]')
  check(`${name}: external link safe`, (await link.getAttribute('href')) === 'https://example.com/alpha' && (await link.getAttribute('rel')) === 'noopener noreferrer' && (await link.getAttribute('target')) === '_blank')
  const imgs = page.locator('.gallery img')
  check(`${name}: gallery has 2 images`, (await imgs.count()) === 2)
  check(`${name}: cover image first`, (await imgs.first().getAttribute('src')).endsWith('/p1/second.webp'))
  check(`${name}: gallery alt localized`, (await imgs.nth(0).getAttribute('alt')) === T.second[lang] && (await imgs.nth(1).getAttribute('alt')) === T.first[lang])
  check(`${name}: gallery lazy + dimensions`, (await imgs.evaluateAll((els) => els.every((el) => el.loading === 'lazy' && el.getAttribute('width') && el.getAttribute('height')))))
  check(`${name}: gallery images actually loaded`, (await imgs.evaluateAll((els) => els.every((el) => el.complete && el.naturalWidth > 0))))
  const back = page.locator('.project-header a.btn--ghost')
  check(`${name}: back link -> portfolio`, (await back.getAttribute('href')) === `/${lang}/portfolio`)
  const html = await page.content()
  check(`${name}: no storage_path / private bucket in DOM`, !html.includes('storage_path') && !html.includes('project-media-private'))
  check(`${name}: only public views requested`, mock.requests.every((r) => !/\/rest\/v1\/(projects|project_images)$/.test(r.path)))
  await purity(page, lang, name)
  check(`${name}: no console/page errors`, ctx.errors.length === 0, ctx.errors.join(' | '))
  // slug change while mounted must not show the previous project
  mock.delayMs = 500 // slow answer: while it is pending the old project must NOT stay on screen
  await page.evaluate(() => { history.pushState({}, '', location.pathname.replace('alpha-site', 'beta-brand')); dispatchEvent(new PopStateEvent('popstate')) })
  await page.waitForTimeout(150)
  check(`${name}: previous project is not shown while the next one loads`, (await page.locator('h1').count()) === 0 || (await page.locator('h1').textContent()) !== T.alpha[lang])
  mock.delayMs = 0
  await page.waitForFunction((title) => document.querySelector('h1')?.textContent === title, T.beta[lang])
  check(`${name}: slug change shows the new project`, (await page.locator('h1').textContent()) === T.beta[lang])
  check(`${name}: project without optional data hides empty blocks`, (await page.locator('.gallery').count()) === 0 && (await page.locator('.project-meta .chip').count()) === 0 && !(await page.locator('.project-meta').textContent()).includes('Test Client'))
  check(`${name}: javascript: URL is never linked`, (await page.locator('a[href^="javascript"]').count()) === 0 && (await page.locator('.project-details__side a[target=_blank]').count()) === 0)
  // unknown slug (client-side) -> 404, no stale SEO tags
  await page.evaluate(() => { history.pushState({}, '', location.pathname.replace('beta-brand', 'does-not-exist')); dispatchEvent(new PopStateEvent('popstate')) })
  await page.waitForFunction((title) => document.querySelector('h1')?.textContent === title, T.notFound[lang])
  check(`${name}: unknown slug -> language-aware 404`, (await page.locator('h1').textContent()) === T.notFound[lang])
  check(`${name}: 404 has home link in ${lang}`, (await page.locator('main a.btn').getAttribute('href')) === `/${lang}`)
  check(`${name}: 404 leaves no canonical/description from previous page`, (await page.locator('link[rel=canonical]').count()) === 0 && (await page.locator('meta[name=description]').count()) === 0)
  check(`${name}: 404 title`, (await page.title()).startsWith(T.notFound[lang]), await page.title())
  await close(ctx)

  const direct = await open(`${MOCK}/${lang}/portfolio/does-not-exist`)
  await direct.page.waitForFunction((title) => document.querySelector('h1')?.textContent === title, T.notFound[lang])
  check(`${name}: direct unknown slug -> 404`, true)
  await htmlMeta(direct.page, lang, `${name}/404`)
  await purity(direct.page, lang, `${name}/404`)
  await close(direct)
}
{
  // Gallery edge cases (en): image without dimensions/alt, broken image, Arabic-only title
  const ctx = await open(`${MOCK}/en/portfolio/delta-web`)
  await ctx.page.waitForSelector('.gallery img')
  const img = ctx.page.locator('.gallery img')
  check('details/delta: alt falls back to title', (await img.getAttribute('alt')) === 'Delta Web')
  check('details/delta: no dimensions -> auto-ratio class', (await img.getAttribute('class')) === 'gallery__img--auto' && !(await img.getAttribute('width')))
  await ctx.page.goto(`${MOCK}/en/portfolio/gamma-print`)
  await ctx.page.waitForSelector('.gallery .media-fallback')
  check('details/gamma: broken image -> placeholder (not a broken icon)', (await ctx.page.locator('.gallery .media-fallback').textContent()) === 'Image unavailable' && (await ctx.page.locator('.gallery img').count()) === 0)
  check('details/gamma: placeholder keeps accessible name', (await ctx.page.locator('.gallery .media-fallback').getAttribute('aria-label')) === 'Gamma Print')
  await ctx.page.goto(`${MOCK}/en/portfolio/epsilon-ar-only`)
  await ctx.page.waitForFunction(() => document.querySelector('h1')?.textContent === 'Page not found')
  check('details/epsilon: project without an English title -> 404 in English (no cross-language fallback)', true)
  await ctx.page.goto(`${MOCK}/ar/portfolio/epsilon-ar-only`)
  await ctx.page.waitForFunction(() => document.querySelector('h1')?.textContent === 'مشروع عربي فقط')
  check('details/epsilon: same project renders in Arabic', true)
  await close(ctx)
}

// ---------------------------------------------------------------- C. Home featured
for (const lang of LANGS) {
  const name = `home/${lang}`
  const ctx = await open(`${MOCK}/${lang}`)
  const { page } = ctx
  await page.waitForSelector('#home-featured-heading')
  await htmlMeta(page, lang, name)
  check(`${name}: featured heading`, (await page.locator('#home-featured-heading').textContent()) === T.featured[lang])
  check(`${name}: max 3 featured cards`, (await page.locator('section[aria-labelledby=home-featured-heading] li.project-card').count()) === 3)
  check(`${name}: featured cards use h3 under the h2`, (await page.locator('section[aria-labelledby=home-featured-heading] li.project-card h3').count()) === 3)
  check(`${name}: link to full portfolio`, (await page.locator('section[aria-labelledby=home-featured-heading] a.btn--ghost').getAttribute('href')) === `/${lang}/portfolio`)
  await page.waitForLoadState('networkidle')
  await purity(page, lang, name)
  check(`${name}: no console/page errors`, ctx.errors.length === 0, ctx.errors.join(' | '))
  await page.locator('section[aria-labelledby=home-featured-heading] a.tile__link').first().click()
  await page.waitForSelector('.gallery img')
  check(`${name}: featured card -> details`, page.url().endsWith(`/${lang}/portfolio/alpha-site`))
  await close(ctx)
}
{
  const empty = newMock(); empty.projects = []; empty.images = []
  const ctx = await open(`${MOCK}/en`, { mock: empty })
  await ctx.page.waitForLoadState('networkidle')
  check('home/empty: featured section hidden', (await ctx.page.locator('#home-featured-heading').count()) === 0)
  check('home/empty: rest of Home intact', (await ctx.page.locator('#home-services-heading').count()) === 1 && (await ctx.page.locator('.cta-band').count()) === 1)
  await close(ctx)
  const failing = newMock(); failing.projectsStatus = 500
  const bad = await open(`${MOCK}/en`, { mock: failing })
  await bad.page.waitForLoadState('networkidle')
  check('home/error: featured section hidden, no crash', (await bad.page.locator('#home-featured-heading').count()) === 0 && (await bad.page.locator('h1').count()) === 1 && bad.errors.length === 0, bad.errors.join('|'))
  await close(bad)
}

// ---------------------------------------------------------------- D. Portfolio states
for (const lang of LANGS) {
  const name = `states/${lang}`
  const empty = newMock(); empty.projects = []; empty.images = []
  let ctx = await open(`${MOCK}/${lang}/portfolio`, { mock: empty })
  await ctx.page.waitForSelector('.empty-state')
  check(`${name}: empty state text`, (await ctx.page.locator('.empty-state').textContent()) === T.empty[lang])
  check(`${name}: no filter bar / cards when empty`, (await ctx.page.locator('.filter-bar, li.project-card').count()) === 0)
  await purity(ctx.page, lang, `${name}/empty`)
  await close(ctx)

  const failing = newMock(); failing.projectsStatus = 500
  ctx = await open(`${MOCK}/${lang}/portfolio`, { mock: failing })
  await ctx.page.waitForSelector('[role=alert]')
  const alert = await ctx.page.locator('[role=alert]').textContent()
  check(`${name}: error notice (portfolio-specific text)`, alert.includes(T.errorPortfolio[lang]) && !/default content|المحتوى الافتراضي|contenu par défaut/.test(alert), alert)
  failing.projectsStatus = 200
  await ctx.page.locator('[role=alert] button').click()
  await ctx.page.waitForSelector('li.project-card')
  check(`${name}: retry recovers`, (await ctx.page.locator('li.project-card').count()) === EXPECT.cards[lang] && (await ctx.page.locator('[role=alert]').count()) === 0)
  await purity(ctx.page, lang, `${name}/retry`)
  await close(ctx)

  const noCats = newMock(); noCats.categoriesStatus = 500
  ctx = await open(`${MOCK}/${lang}/portfolio`, { mock: noCats })
  await ctx.page.waitForSelector('li.project-card')
  check(`${name}: categories failure -> projects still listed without filters`, (await ctx.page.locator('.filter-bar').count()) === 0 && (await ctx.page.locator('li.project-card').count()) === EXPECT.cards[lang])
  await close(ctx)

  const slow = newMock(); slow.delayMs = 700
  ctx = await open(`${MOCK}/${lang}/portfolio`, { mock: slow })
  await ctx.page.waitForSelector('[role=status]', { state: 'attached' })
  check(`${name}: loading status message`, (await ctx.page.locator('[role=status]').textContent()) === T.loading[lang])
  check(`${name}: skeletons while loading`, (await ctx.page.locator('.skeleton').count()) > 0)
  await ctx.page.waitForSelector('li.project-card')
  check(`${name}: loading UI gone afterwards`, (await ctx.page.locator('.skeleton').count()) === 0)
  await close(ctx)

  const slowDetail = newMock(); slowDetail.delayMs = 700
  ctx = await open(`${MOCK}/${lang}/portfolio/alpha-site`, { mock: slowDetail })
  await ctx.page.waitForSelector('[role=status]', { state: 'attached' })
  check(`${name}: details loading state offers a back link`, (await ctx.page.locator('main a.btn--ghost').count()) === 1)
  await ctx.page.waitForSelector('.gallery img')
  await close(ctx)

  const failDetail = newMock(); failDetail.projectsStatus = 500
  ctx = await open(`${MOCK}/${lang}/portfolio/alpha-site`, { mock: failDetail })
  await ctx.page.waitForSelector('[role=alert]')
  check(`${name}: details error is NOT a 404`, (await ctx.page.locator('h1').count()) === 0 || (await ctx.page.locator('h1').textContent()) !== T.notFound[lang])
  failDetail.projectsStatus = 200
  await ctx.page.locator('[role=alert] button').click()
  await ctx.page.waitForSelector('h1')
  check(`${name}: details retry recovers`, (await ctx.page.locator('h1').textContent()) === T.alpha[lang])
  await close(ctx)
}

// ---------------------------------------------------------------- E. Supabase NOT configured (plain build)
{
  const ctx = await open(`${PLAIN}/en/portfolio`, { network: false })
  await ctx.page.waitForSelector('.empty-state')
  check('unconfigured: portfolio shows the empty state', (await ctx.page.locator('.empty-state').textContent()) === T.empty.en)
  check('unconfigured: Supabase chunk never requested', !ctx.requested.some((u) => /\/data-[^/]+\.js/.test(u)), ctx.requested.filter((u) => u.includes('data-')).join())
  await ctx.page.goto(`${PLAIN}/en/portfolio/anything`)
  await ctx.page.waitForFunction(() => document.querySelector('h1')?.textContent === 'Page not found')
  check('unconfigured: details -> 404', true)
  await ctx.page.goto(`${PLAIN}/ar`)
  await ctx.page.waitForSelector('#home-services-heading')
  check('unconfigured: Home has no featured block', (await ctx.page.locator('#home-featured-heading').count()) === 0)
  check('unconfigured: no errors', ctx.errors.length === 0, ctx.errors.join('|'))
  await close(ctx)
}

// ---------------------------------------------------------------- F. axe (real browser: includes color-contrast)
async function axe(page, name) {
  await page.evaluate(axeSource)
  const out = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }))
  check(`axe ${name}: 0 violations`, out.violations.length === 0, out.violations.map((v) => `${v.id}(${v.nodes.length}): ${v.nodes[0].target.join(' ')}`).join('; '))
}
for (const lang of ['ar', 'en', 'fr']) {
  for (const route of ['', '/portfolio', '/portfolio?category=web', '/portfolio/alpha-site', '/portfolio/nope']) {
    const ctx = await open(`${MOCK}/${lang}${route}`)
    await ctx.page.waitForLoadState('networkidle')
    await ctx.page.waitForTimeout(150)
    await axe(ctx.page, `${lang}${route}`)
    await close(ctx)
  }
}

// ---------------------------------------------------------------- G. Responsive / RTL / screenshots
const ROUTES = ['', '/services', '/solutions', '/about', '/contact', '/portfolio', '/portfolio/alpha-site', '/portfolio/beta-brand', '/portfolio/nope']
for (const lang of ['ar', 'en', 'fr']) {
  for (const width of [375, 768, 1280]) {
    for (const route of ROUTES) {
      const ctx = await open(`${MOCK}/${lang}${route}`, { width })
      await ctx.page.waitForLoadState('networkidle')
      await ctx.page.waitForTimeout(100)
      check(`responsive ${lang}${route || '/'} @${width}: no horizontal overflow`, await noOverflow(ctx.page))
      if (SHOTS && (lang === 'ar' || (lang === 'en' && width === 1280) || route === '/portfolio')) {
        await ctx.page.screenshot({ path: path.join(SHOTS, `${lang}-${width}-${(route || 'home').replace(/\W+/g, '_')}.png`), fullPage: true })
      }
      await close(ctx)
    }
  }
}
for (const lang of LANGS) {
  const ctx = await open(`${MOCK}/${lang}/portfolio`, { width: 1280 })
  await ctx.page.waitForSelector('li.project-card')
  const xs = await ctx.page.locator('li.project-card').evaluateAll((els) => els.slice(0, 3).map((el) => Math.round(el.getBoundingClientRect().x)))
  const ok = lang === 'ar' ? xs[0] > xs[1] && xs[1] > xs[2] : xs[0] < xs[1] && xs[1] < xs[2]
  check(`rtl/ltr grid order ${lang}`, ok, xs.join(','))
  check(`3 columns at 1280 ${lang}`, new Set(xs).size === 3)
  await close(ctx)
  const tablet = await open(`${MOCK}/${lang}/portfolio`, { width: 768 })
  await tablet.page.waitForSelector('li.project-card')
  check(`2 columns at 768 ${lang}`, new Set(await tablet.page.locator('li.project-card').evaluateAll((els) => els.slice(0, 4).map((el) => Math.round(el.getBoundingClientRect().x)))).size === 2)
  await close(tablet)
  const phone = await open(`${MOCK}/${lang}/portfolio`, { width: 375 })
  await phone.page.waitForSelector('li.project-card')
  check(`1 column at 375 ${lang}`, new Set(await phone.page.locator('li.project-card').evaluateAll((els) => els.slice(0, 4).map((el) => Math.round(el.getBoundingClientRect().x)))).size === 1)
  await close(phone)
}
{
  // back arrow mirrors in RTL and not in LTR
  for (const [lang, expected] of [['ar', 'none'], ['en', 'matrix(-1, 0, 0, 1, 0, 0)']]) {
    const ctx = await open(`${MOCK}/${lang}/portfolio/alpha-site`)
    await ctx.page.waitForSelector('.project-header .icon-back')
    const tf = await ctx.page.locator('.project-header .icon-back').evaluate((el) => getComputedStyle(el).transform)
    check(`back arrow direction ${lang}`, tf === expected, tf)
    await close(ctx)
  }
}

await browser.close()
servers.forEach((s) => s.close())
console.log(`\nPASS ${results.pass}  FAIL ${results.fail}`)
results.failures.forEach((f) => console.log('FAIL:', f))
process.exit(results.fail ? 1 : 0)
