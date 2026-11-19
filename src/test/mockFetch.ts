import { vi } from 'vitest'

export type MockRoutes = Record<string, { status: number; body?: unknown }>

// Routes are keyed "METHOD /path" (path without query). Unmatched requests get 404.
export function mockFetch(routes: MockRoutes) {
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const path = String(input).split('?')[0]
    const r = routes[`${init?.method ?? 'GET'} ${path}`] ?? { status: 404, body: { error: 'Tidak ditemukan' } }
    return new Response(r.body === undefined ? null : JSON.stringify(r.body), {
      status: r.status,
      headers: { 'Content-Type': 'application/json' },
    })
  })
  globalThis.fetch = fn as typeof fetch
  return fn
}
