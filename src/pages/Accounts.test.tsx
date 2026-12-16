import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import Accounts from './Accounts'
import { mockFetch } from '../test/mockFetch'

const guru = { id: '1', username: 'guru1', name: 'Bu Siti', role: 'GURU' }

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
})
