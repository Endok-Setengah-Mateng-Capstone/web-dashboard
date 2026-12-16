import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import App from './App'
import { mockFetch } from './test/mockFetch'

const renderApp = () =>
  render(
    <MemoryRouter initialEntries={['/']}>
      <App />
    </MemoryRouter>,
  )

describe('App', () => {
  it('unauthorizedRedirectsToLogin', async () => {
    mockFetch({ 'GET /api/guru/me': { status: 401, body: { error: 'Belum masuk' } } })
    renderApp()
    await screen.findByRole('heading', { name: 'Masuk' })
  })

  it('meServerErrorShowsRetry', async () => {
    const f = mockFetch({ 'GET /api/guru/me': { status: 500, body: { error: 'Server error' } } })
    renderApp()
    expect(await screen.findByRole('alert')).toHaveTextContent('Gagal memuat data, coba lagi.')
    await userEvent.click(screen.getByRole('button', { name: 'Muat ulang' }))
    await waitFor(() => expect(f).toHaveBeenCalledTimes(2))
  })

  it('guruDoesNotSeeAdminLinks', async () => {
    mockFetch({ 'GET /api/guru/me': { status: 200, body: { id: '1', name: 'Bu Siti', role: 'GURU' } } })
    renderApp()
    await screen.findByText('Bu Siti')
    screen.getByRole('link', { name: 'Ujian' })
    expect(screen.queryByRole('link', { name: 'Akun Guru' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Siswa' })).toBeNull()
  })

  it('adminSeesAdminLinks', async () => {
    mockFetch({ 'GET /api/guru/me': { status: 200, body: { id: '2', name: 'Pak Admin', role: 'ADMIN' } } })
    renderApp()
    await screen.findByText('Pak Admin')
    screen.getByRole('link', { name: 'Akun Guru' })
    screen.getByRole('link', { name: 'Siswa' })
  })
})
