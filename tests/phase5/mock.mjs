/**
 * Network-level MOCK of the Supabase REST API for the Phase 5 tests.
 * Nothing here talks to a real Supabase project. Contact values are synthetic (example.test).
 */
export const MOCK_ORIGIN = 'https://mock.supabase.test'

export const SETTINGS_BOTH = [
  { key: 'contact_whatsapp', value: '+212 6 12 34 56 78' },
  { key: 'contact_email', value: 'hello@example.test' },
]
export const SETTINGS_EMPTY = [
  { key: 'contact_whatsapp', value: null },
  { key: 'contact_email', value: null },
]

const EXTRA_SERVICE = {
  id: '11111111-1111-1111-1111-111111111111',
  slug: 'custom-extra',
  sort_order: 99,
  title: { ar: 'خدمة إضافية', fr: 'Service supplémentaire', en: 'Extra service' },
  summary: {},
  description: {},
  icon: null,
  is_published: true,
}
export const SERVICES_WITH_EXTRA = [EXTRA_SERVICE]

/** Mutable behaviour so each test can flip it. inquiryMode: ok | invalid | rate | server | abort */
export function newMock() {
  return {
    settings: SETTINGS_BOTH,
    settingsStatus: 200,
    services: [],
    inquiryMode: 'ok',
    inquiryDelayMs: 0,
    requests: [], // every request to the mock origin
    inquiries: [], // parsed POSTs to /rest/v1/inquiries
  }
}

export async function installMock(context, mock) {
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
    mock.requests.push({ method: request.method(), path: url.pathname, search: url.search })
    const json = (status, body) =>
      route.fulfill({ status, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify(body) })

    const table = url.pathname.replace('/rest/v1/', '')
    if (table === 'inquiries') {
      if (request.method() !== 'POST') return json(401, { code: '42501', message: 'permission denied for table inquiries' })
      mock.inquiries.push({
        body: request.postDataJSON(),
        headers: request.headers(),
        search: url.search,
      })
      if (mock.inquiryDelayMs) await new Promise((resolve) => setTimeout(resolve, mock.inquiryDelayMs))
      switch (mock.inquiryMode) {
        case 'abort':
          return route.abort('failed')
        case 'rate':
          return json(400, { code: 'P0001', message: 'inquiries rate limit exceeded', details: null, hint: null })
        case 'invalid':
          return json(400, { code: '23514', message: 'violates check constraint', details: null, hint: null })
        case 'server':
          return json(500, { code: 'XX000', message: 'boom', details: null, hint: null })
        default:
          return route.fulfill({ status: 201, headers: cors, body: '' })
      }
    }
    if (table === 'site_settings') {
      if (mock.settingsStatus !== 200) return json(mock.settingsStatus, { code: 'XX000', message: 'boom' })
      return json(200, mock.settings)
    }
    if (table === 'services') return json(200, mock.services)
    if (table === 'categories' || table === 'public_projects' || table === 'public_project_images') return json(200, [])
    return json(404, { code: 'PGRST205', message: `unexpected table ${table}` })
  })
}
