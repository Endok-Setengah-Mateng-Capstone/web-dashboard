import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import App from './../App'
import { mockFetch } from '../test/mockFetch'

const me = { id: '1', name: 'Bu Siti', role: 'GURU' }
const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

async function fillAndSubmit() {
  await userEvent.type(screen.getByLabelText('Username'), 'guru1')
  await userEvent.type(screen.getByLabelText('Password'), 'salah')
  await userEvent.click(screen.getByRole('button', { name: 'Masuk' }))
}

describe('Login', () => {
  it('wrongPasswordShowsServerMessage', async () => {
    mockFetch({ 'POST /api/guru/login': { status: 422, body: { error: 'Username atau password salah' } } })
    renderAt('/login')
    await fillAndSubmit()
    expect((await screen.findByRole('alert')).textContent).toBe('Username atau password salah')
  })

  it('successNavigatesToExamList', async () => {
    mockFetch({
      'POST /api/guru/login': { status: 200, body: me },
      'GET /api/guru/me': { status: 200, body: me },
    })
    renderAt('/login')
    await fillAndSubmit()
    await screen.findByRole('heading', { name: 'Daftar Ujian' })
  })

  it('logoutCallsApiAndReturnsToLogin', async () => {
    const fetchMock = mockFetch({
      'GET /api/guru/me': { status: 200, body: me },
      'POST /api/guru/logout': { status: 204 },
    })
    renderAt('/')
    await userEvent.click(await screen.findByRole('button', { name: 'Keluar' }))
    await screen.findByRole('heading', { name: 'Masuk' })
    expect(fetchMock.mock.calls.some(([u, i]) => u === '/api/guru/logout' && i?.method === 'POST')).toBe(true)
  })

  it('logoutFailureStaysAndShowsError', async () => {
    mockFetch({
      'GET /api/guru/me': { status: 200, body: me },
      'GET /api/guru/exams': { status: 200, body: [] },
      'POST /api/guru/logout': { status: 500, body: { error: 'Server error' } },
    })
    renderAt('/')
    await userEvent.click(await screen.findByRole('button', { name: 'Keluar' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Gagal keluar, coba lagi.')
    expect(screen.queryByRole('heading', { name: 'Masuk' })).toBeNull()
  })

  it('offlineLoginShowsIndonesianMessage', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch')) as typeof fetch
    renderAt('/login')
    await fillAndSubmit()
    expect((await screen.findByRole('alert')).textContent).toBe('Tidak dapat terhubung ke server')
  })

  it('inputsHaveAccessibleLabels', () => {
    renderAt('/login')
    expect(screen.getByLabelText('Username')).toBeTruthy()
    expect(screen.getByLabelText('Password')).toBeTruthy()
  })
})
