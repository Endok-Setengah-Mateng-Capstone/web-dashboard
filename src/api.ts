export class ApiError extends Error {
  status: number
  body: unknown
  constructor(status: number, body: unknown, message: string) {
    super(message)
    this.status = status
    this.body = body
  }
}

let onUnauthorized: () => void = () => {}
export const setOnUnauthorized = (fn: () => void) => {
  onUnauthorized = fn
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const init: RequestInit = { method, credentials: 'same-origin' }
  if (body instanceof FormData) init.body = body
  else if (method !== 'GET') {
    // Backend answers 415 to non-GET without a JSON content type, so data-less calls send `{}`.
    init.headers = { 'Content-Type': 'application/json' }
    init.body = JSON.stringify(body ?? {})
  }
  const res = await fetch(path, init)
  const text = await res.text()
  let parsed: unknown
  try {
    parsed = text ? JSON.parse(text) : undefined
  } catch {
    parsed = text
  }
  if (!res.ok) {
    const msg = (parsed as { error?: unknown } | undefined)?.error
    if (res.status === 401) onUnauthorized()
    throw new ApiError(res.status, parsed, typeof msg === 'string' ? msg : `Permintaan gagal (${res.status})`)
  }
  return parsed as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  send: <T>(method: string, path: string, body?: unknown) => request<T>(method, path, body),
}

export const errorMessage = (e: unknown) => (e instanceof ApiError ? e.message : 'Tidak dapat terhubung ke server')
