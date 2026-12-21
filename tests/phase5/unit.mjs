/**
 * Phase 5 unit tests for the PURE logic in src/public/contact.ts (no browser, no network, no Supabase).
 *   ATRIA_TOOLS=/scratch/dir node tests/phase5/unit.mjs      (needs `esbuild` installed there)
 */
import path from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import { makeRunner } from '../phase4/lib.mjs'

const TOOLS = process.env.ATRIA_TOOLS
if (!TOOLS) throw new Error('Set ATRIA_TOOLS')
const require = createRequire(path.join(TOOLS, 'x.js'))
const esbuild = require('esbuild')
const root = path.resolve(import.meta.dirname, '../..')
const out = path.join(TOOLS, 'unit-contact.mjs')
await esbuild.build({ entryPoints: [path.join(root, 'src/public/contact.ts')], bundle: true, format: 'esm', outfile: out, logLevel: 'error' })
const c = await import(pathToFileURL(out).href + `?t=${Date.now()}`)
fs.rmSync(out)

const { results, check } = makeRunner()
const ok = { name: 'Amal', email: 'amal@example.test', phone: '', service: '', message: 'Hello', website: '' }
const v = (patch) => c.validateContact({ ...ok, ...patch })

// Required fields
check('valid form → no errors', Object.keys(v({})).length === 0)
check('empty name', v({ name: '' }).name === 'nameRequired')
check('whitespace name', v({ name: '   ' }).name === 'nameRequired')
check('name 200 ok', !v({ name: 'a'.repeat(200) }).name)
check('name 201 too long', v({ name: 'a'.repeat(201) }).name === 'nameTooLong')
check('empty email', v({ email: '' }).email === 'emailRequired')
check('empty message', v({ message: '' }).message === 'messageRequired')
check('whitespace message', v({ message: ' \n ' }).message === 'messageRequired')
check('message 5000 ok', !v({ message: 'a'.repeat(5000) }).message)
check('message 5001 too long', v({ message: 'a'.repeat(5001) }).message === 'messageTooLong')
check('all empty → name,email,message', JSON.stringify(Object.keys(c.validateContact(c.emptyValues())).sort()) === '["email","message","name"]')
// Email format (mirrors the DB check)
for (const bad of ['abc', 'a@b', '@b.co', 'a@', 'a b@c.de', 'a@@b.co', 'a@b c.de'])
  check(`invalid email "${bad}"`, v({ email: bad }).email === 'emailInvalid')
for (const good of ['a@b.co', 'first.last+tag@sub.example.org', 'ÿ@b.co', ' padded@example.test '])
  check(`valid email "${good}"`, !v({ email: good }).email)
check('email 255 chars invalid', v({ email: `${'a'.repeat(246)}@example.com` }).email === 'emailInvalid')
// Phone (optional, mirrors the DB check)
check('phone optional empty', !v({ phone: '' }).phone)
check('phone "   " treated as empty', !v({ phone: '   ' }).phone)
check('phone valid', !v({ phone: '+212 (6) 12-34.56/78' }).phone)
check('phone letters invalid', v({ phone: '06abc' }).phone === 'phoneInvalid')
check('phone too short', v({ phone: '1234' }).phone === 'phoneInvalid')
check('phone too long', v({ phone: '1'.repeat(31) }).phone === 'phoneInvalid')
// Honeypot
check('honeypot empty → not tripped', !c.isHoneypotTripped(ok))
check('honeypot filled → tripped', c.isHoneypotTripped({ ...ok, website: 'http://spam' }))
check('honeypot whitespace → tripped', c.isHoneypotTripped({ ...ok, website: ' ' }))
// WhatsApp setting
const wa = (x) => c.readContactChannels({ contact_whatsapp: x }).whatsapp
check('wa international +', wa('+212 6 12 34 56 78')?.url === 'https://wa.me/212612345678')
check('wa display', wa('+212 6 12 34 56 78')?.display === '+212612345678')
check('wa 00 prefix', wa('00212612345678')?.url === 'https://wa.me/212612345678')
check('wa punctuation', wa('+1 (415) 555-0100')?.url === 'https://wa.me/14155550100')
check('wa number type', wa(212612345678)?.url === 'https://wa.me/212612345678')
check('wa null hidden', wa(null) === null)
check('wa empty hidden', wa('') === null && wa('   ') === null)
check('wa undefined hidden', c.readContactChannels({}).whatsapp === null && c.readContactChannels(null).whatsapp === null)
check('wa local number (leading 0) hidden', wa('0612345678') === null)
check('wa letters hidden', wa('+212abc') === null && wa('call me') === null)
check('wa too short hidden', wa('+1234567') === null)
check('wa too long hidden', wa('+1234567890123456') === null)
check('wa object/array/bool hidden', wa({ a: 1 }) === null && wa([1]) === null && wa(true) === null)
check('wa url injection hidden', wa('+212612345678?text=x') === null && wa('https://evil.test') === null)
// Email setting
const em = (x) => c.readContactChannels({ contact_email: x }).email
check('email setting ok', em('hello@example.test')?.url === 'mailto:hello@example.test')
check('email trimmed', em('  hello@example.test ')?.address === 'hello@example.test')
check('email null/empty hidden', em(null) === null && em('') === null && em(undefined) === null)
check('email invalid hidden', em('nope') === null && em('a@b') === null)
check('email header injection hidden', em('a@b.co?bcc=x@y.zz') === null && em('a@b.co&cc=x') === null && em('a@b.co,c@d.ee') === null && em('a@b.co#x') === null)
check('email non-string hidden', em(5) === null && em({}) === null)
check('hasChannels', c.hasChannels(c.readContactChannels({ contact_email: 'a@b.co' })) && !c.hasChannels(c.readContactChannels({ contact_email: null, contact_whatsapp: null })))
// Service pathway
const svc = (slug, title = slug) => ({ id: slug, slug, key: null, title, summary: '', description: null, includes: [], isDraft: false })
const options = c.buildServiceOptions([svc('design-branding'), svc('web-ecommerce'), svc('web-ecommerce'), svc('Bad Slug'), svc('custom-extra')])
check('options dedupe + drop invalid slug', options.map((o) => o.slug).join() === 'design-branding,web-ecommerce,custom-extra')
check('resolve known', c.resolveServiceParam('web-ecommerce', options) === 'web-ecommerce')
check('resolve unknown → ""', c.resolveServiceParam('nope', options) === '')
check('resolve null/empty → ""', c.resolveServiceParam(null, options) === '' && c.resolveServiceParam('', options) === '')
check('resolve is case-sensitive', c.resolveServiceParam('Web-Ecommerce', options) === '')
check('route with service', c.contactRouteForService('/contact', 'web-ecommerce') === '/contact?service=web-ecommerce')
check('route without service', c.contactRouteForService('/contact', null) === '/contact' && c.contactRouteForService('/contact', '') === '/contact')
check('route rejects unsafe slug', c.contactRouteForService('/contact', 'a&b=c') === '/contact')

console.log(`unit: ${results.pass} passed, ${results.fail} failed`)
for (const f of results.failures) console.log('FAIL', f)
process.exit(results.fail ? 1 : 0)
