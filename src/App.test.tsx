import { render, screen } from '@testing-library/react'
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

  it('guruDoesNotSeeAdminLinks', async () => {
    mockFetch({ 'GET /api/guru/me': { status: 200, body: { id: '1', name: 'Bu Siti', role: 'GURU' } } })
    renderApp()
    await screen.findByText('Bu Siti')
    screen.getByRole('link', { name: 'Ujian' })
    expect(screen.queryByRole('link', { name: 'Akun Guru' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Siswa' })).toBeNull()
  })

  it('adminSeesAdminLinks', async () => {
    mockFetch({ 'GET /api/guru/me': { status: 200, body: { id: '2', name: 'Admin', role: 'ADMIN' } } })
    renderApp()
    await screen.findByText('Admin')
    screen.getByRole('link', { name: 'Akun Guru' })
    screen.getByRole('link', { name: 'Siswa' })
  })
})
