import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Accounts from './Accounts'
import { mockFetch } from '../test/mockFetch'

const guru = { id: '1', username: 'guru1', name: 'Bu Siti', role: 'GURU', active: true }
const admin = { id: '9', username: 'admin', name: 'Pak Admin', role: 'ADMIN', active: true }
const asMe = (id: string) =>
  render(
    <MemoryRouter>
      <Routes>
        <Route element={<Outlet context={{ id, name: 'x', role: 'ADMIN' }} />}>
          <Route index element={<Accounts />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )

afterEach(() => vi.restoreAllMocks())

describe('Accounts', () => {
  it('createGuruAccountDuplicateShowsError', async () => {
    mockFetch({
      'GET /api/guru/admin/accounts': { status: 200, body: [guru] },
      'POST /api/guru/admin/accounts': { status: 422, body: { error: 'Username sudah dipakai' } },
    })
    render(<Accounts />)
    await screen.findByText('Bu Siti')
    const u = userEvent.setup()
    await u.type(screen.getByLabelText('Username'), 'guru1')
    await u.type(screen.getByLabelText('Nama'), 'Pak Budi')
    await u.type(screen.getByLabelText('Password'), 'secret123')
    await u.click(screen.getByRole('button', { name: 'Tambah guru' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Username sudah dipakai')
  })

  it('createGuruAccountAddsRow', async () => {
    mockFetch({
      'GET /api/guru/admin/accounts': { status: 200, body: [guru] },
      'POST /api/guru/admin/accounts': { status: 201, body: { id: '2', username: 'guru2', name: 'Pak Budi', role: 'GURU' } },
    })
    render(<Accounts />)
    await screen.findByText('Bu Siti')
    const u = userEvent.setup()
    await u.type(screen.getByLabelText('Username'), 'guru2')
    await u.type(screen.getByLabelText('Nama'), 'Pak Budi')
    await u.type(screen.getByLabelText('Password'), 'secret123')
    await u.click(screen.getByRole('button', { name: 'Tambah guru' }))
    await screen.findByText('Pak Budi')
  })

  it('generateFillsVisiblePassword', async () => {
    const f = mockFetch({
      'GET /api/guru/admin/accounts': { status: 200, body: [guru] },
      'POST /api/guru/admin/accounts': { status: 201, body: { id: '2', username: 'guru2', name: 'Pak Budi', role: 'GURU', active: true } },
    })
    render(<Accounts />)
    await screen.findByText('Bu Siti')
    const u = userEvent.setup()
    await u.type(screen.getByLabelText('Username'), 'guru2')
    await u.type(screen.getByLabelText('Nama'), 'Pak Budi')
    await u.click(screen.getByRole('button', { name: 'Buat otomatis' }))
    const pw = screen.getByLabelText('Password') as HTMLInputElement
    expect(pw.type).toBe('text')
    expect(pw.value).toHaveLength(10)
    const generated = pw.value
    screen.getByRole('button', { name: 'Salin' })
    await u.click(screen.getByRole('button', { name: 'Tambah guru' }))
    await screen.findByText('Pak Budi')
    const post = f.mock.calls.find(([, i]) => i?.method === 'POST')!
    expect(JSON.parse(post[1]!.body as string).password).toBe(generated)
  })

  it('resetGuruPasswordPosts', async () => {
    const f = mockFetch({
      'GET /api/guru/admin/accounts': { status: 200, body: [guru] },
      'POST /api/guru/admin/accounts/1/reset-password': { status: 204 },
    })
    asMe('9')
    await screen.findByText('Bu Siti')
    const u = userEvent.setup()
    await u.click(screen.getByRole('button', { name: 'Reset password' }))
    const form = screen.getByLabelText('Password baru untuk Bu Siti (guru1)').closest('form')!
    await u.click(within(form).getByRole('button', { name: 'Buat otomatis' }))
    await u.click(within(form).getByRole('button', { name: 'Simpan' }))
    expect((await screen.findByText('Password diganti')).getAttribute('role')).toBe('status')
    const post = f.mock.calls.find(([p, i]) => i?.method === 'POST' && String(p).endsWith('reset-password'))!
    expect(JSON.parse(post[1]!.body as string).password).toHaveLength(10)
  })

  it('toggleGuruAsksConfirmAndUpdatesStatus', async () => {
    const f = mockFetch({
      'GET /api/guru/admin/accounts': { status: 200, body: [guru] },
      'POST /api/guru/admin/accounts/1/toggle': { status: 200, body: { active: false } },
    })
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    asMe('9')
    await screen.findByText('Bu Siti')
    await userEvent.click(screen.getByRole('button', { name: 'Nonaktifkan' }))
    expect(confirm).toHaveBeenCalledWith('Nonaktifkan akun Bu Siti? Guru ini tidak bisa masuk sampai diaktifkan lagi.')
    expect(f.mock.calls.filter(([, i]) => i?.method === 'POST')).toHaveLength(0)
    await userEvent.click(screen.getByRole('button', { name: 'Nonaktifkan' }))
    await screen.findByText('Nonaktif')
    screen.getByRole('button', { name: 'Aktifkan' })
  })

  it('roleShownInIndonesian', async () => {
    mockFetch({ 'GET /api/guru/admin/accounts': { status: 200, body: [guru, admin] } })
    asMe('9')
    await screen.findByText('Bu Siti')
    const roles = [...screen.getByRole('table').querySelectorAll('tbody tr')].map((r) => r.children[2].textContent)
    expect(roles).toEqual(['Guru', 'Admin'])
  })

  it('ownAccountHasNoDeactivate', async () => {
    mockFetch({ 'GET /api/guru/admin/accounts': { status: 200, body: [guru, admin] } })
    asMe('9')
    await screen.findByText('Pak Admin')
    expect(screen.getAllByRole('button', { name: 'Nonaktifkan' })).toHaveLength(1)
  })

  it('typedPasswordHiddenAfterGeneratedOneWasSubmitted', async () => {
    mockFetch({
      'GET /api/guru/admin/accounts': { status: 200, body: [guru] },
      'POST /api/guru/admin/accounts': { status: 201, body: { id: '2', username: 'guru2', name: 'Pak Budi', role: 'GURU', active: true } },
    })
    render(<Accounts />)
    await screen.findByText('Bu Siti')
    const u = userEvent.setup()
    await u.type(screen.getByLabelText('Username'), 'guru2')
    await u.type(screen.getByLabelText('Nama'), 'Pak Budi')
    await u.click(screen.getByRole('button', { name: 'Buat otomatis' }))
    await u.click(screen.getByRole('button', { name: 'Tambah guru' }))
    await screen.findByText('Pak Budi')
    await u.type(screen.getByLabelText('Password'), 'rahasia')
    expect((screen.getByLabelText('Password') as HTMLInputElement).type).toBe('password')
  })
})
