import { createRequire } from 'node:module'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { categories, images, projects } from './fixtures.mjs'

export const MOCK_ORIGIN = 'https://mock.supabase.test'

/** Mutable behaviour of the mocked Supabase so a test can flip it between scenarios. */
export function newMock() {
  return {
    projects, images, categories,
    projectsStatus: 200, categoriesStatus: 200, imagesStatus: 200, delayMs: 0,
    requests: [],
  }
}

const svg = (label) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000"><rect width="1600" height="1000" fill="#475569"/><text x="800" y="520" font-size="90" text-anchor="middle" fill="#fff" font-family="sans-serif">${label}</text></svg>`

const parseIn = (value) => value.replace(/^in\.\(/, '').replace(/\)$/, '').split(',').map((v) => v.replace(/^"|"$/g, ''))

export async function installMock(context, mock) {
  const cors = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'GET,OPTIONS',
    'access-control-expose-headers': '*',
  }
  await context.route(`${MOCK_ORIGIN}/**`, async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    mock.requests.push({ method: request.method(), path: url.pathname, search: url.search })
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    if (mock.delayMs) await new Promise((resolve) => setTimeout(resolve, mock.delayMs))
    const json = (status, body, extra = {}) =>
      route.fulfill({ status, headers: { ...cors, 'content-type': 'application/json', ...extra }, body: JSON.stringify(body) })

    if (url.pathname.startsWith('/storage/v1/object/public/')) {
      if (url.pathname.includes('/broken/')) return route.fulfill({ status: 404, headers: cors, body: 'not found' })
      return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'image/svg+xml' }, body: svg(url.pathname.split('/').pop()) })
    }
    const table = url.pathname.replace('/rest/v1/', '')
    const q = url.searchParams
    const wantsObject = (request.headers()['accept'] ?? '').includes('vnd.pgrst.object')
    let rows
    if (table === 'public_projects') {
      if (mock.projectsStatus !== 200) return json(mock.projectsStatus, { code: 'XX000', message: 'boom' })
      rows = mock.projects
      if (q.get('slug')) rows = rows.filter((r) => `eq.${r.slug}` === q.get('slug'))
    } else if (table === 'public_project_images') {
      if (mock.imagesStatus !== 200) return json(mock.imagesStatus, { code: 'XX000', message: 'boom' })
      rows = mock.images
      const pid = q.get('project_id')
      if (pid?.startsWith('eq.')) rows = rows.filter((r) => r.project_id === pid.slice(3))
      if (pid?.startsWith('in.')) rows = rows.filter((r) => parseIn(pid).includes(r.project_id))
      rows = [...rows].sort((a, b) => a.sort_order - b.sort_order)
    } else if (table === 'categories') {
      if (mock.categoriesStatus !== 200) return json(mock.categoriesStatus, { code: 'XX000', message: 'boom' })
      rows = mock.categories
    } else if (table === 'services' || table === 'site_settings') {
      rows = []
    } else {
      return json(404, { code: 'PGRST205', message: `unexpected table ${table}` })
    }
    if (wantsObject) {
      if (rows.length !== 1) return json(406, { code: 'PGRST116', message: 'no rows' })
      return json(200, rows[0])
    }
    return json(200, rows)
  })
}

/** Static server for a built `dist` with SPA fallback (like Netlify `_redirects`). */
export function serve(dir, port) {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' }
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    let file = path.join(dir, pathname)
    if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dir, 'index.html')
    res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream' })
    fs.createReadStream(file).pipe(res)
  })
  return new Promise((resolve) => server.listen(port, () => resolve(server)))
}

export function makeRunner() {
  const results = { pass: 0, fail: 0, failures: [] }
  const check = (name, ok, detail = '') => {
    if (ok) results.pass++
    else {
      results.fail++
      results.failures.push(`${name}${detail ? ` — ${detail}` : ''}`)
    }
  }
  return { results, check }
}

export const tools = (dir) => createRequire(path.join(dir, 'x.js'))
