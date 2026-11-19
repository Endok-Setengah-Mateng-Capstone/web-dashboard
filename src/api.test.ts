import { describe, expect, it, vi } from 'vitest'
import { ApiError, api, setOnUnauthorized } from './api'
import { mockFetch } from './test/mockFetch'

describe('api', () => {
  it('apiSendsJsonContentTypeAndSameOriginCredentials', async () => {
    const f = mockFetch({ 'POST /api/guru/login': { status: 200, body: { id: '1', name: 'Bu Siti', role: 'GURU' } } })
    await api.send('POST', '/api/guru/login', { username: 'a', password: 'b' })
    const init = f.mock.calls[0][1]!
    expect(init.credentials).toBe('same-origin')
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json')
    expect(init.body).toBe('{"username":"a","password":"b"}')
  })

  it('leavesFormDataContentTypeToBrowser', async () => {
    const f = mockFetch({ 'POST /api/guru/admin/students/import': { status: 200, body: { imported: 1 } } })
    await api.send('POST', '/api/guru/admin/students/import', new FormData())
    expect(new Headers(f.mock.calls[0][1]!.headers).has('Content-Type')).toBe(false)
  })

  it('apiThrowsApiErrorWithServerMessage', async () => {
    mockFetch({ 'POST /api/guru/login': { status: 422, body: { error: 'Username atau password salah' } } })
    const err = (await api.send('POST', '/api/guru/login', {}).catch((e: unknown) => e)) as ApiError
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(422)
    expect(err.message).toBe('Username atau password salah')
    expect(err.body).toEqual({ error: 'Username atau password salah' })
  })

  it('callsUnauthorizedHandlerOn401', async () => {
    const h = vi.fn()
    setOnUnauthorized(h)
    mockFetch({ 'GET /api/guru/me': { status: 401, body: { error: 'Belum masuk' } } })
    await expect(api.get('/api/guru/me')).rejects.toBeInstanceOf(ApiError)
    expect(h).toHaveBeenCalledOnce()
    setOnUnauthorized(() => {})
  })

  it('nonGetWithoutBodySendsEmptyJson', async () => {
    const f = mockFetch({ 'POST /api/guru/logout': { status: 204 } })
    await api.send('POST', '/api/guru/logout')
    const init = f.mock.calls[0][1]!
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json')
    expect(init.body).toBe('{}')
  })

  it('handles204WithoutBody', async () => {
    mockFetch({ 'POST /api/guru/logout': { status: 204 } })
    await expect(api.send('POST', '/api/guru/logout')).resolves.toBeUndefined()
  })
})
