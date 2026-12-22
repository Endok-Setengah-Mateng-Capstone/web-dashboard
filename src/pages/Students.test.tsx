import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import Students from './Students'
import { mockFetch } from '../test/mockFetch'

const ani = { nisn: '1234567890', name: 'Ani Lestari', className: 'XII IPA 1', active: true }
const csv = () => new File(['nisn,nama,kelas,password\n'], 's.csv', { type: 'text/csv' })

describe('Students', () => {
  it('importErrorsShownPerLine', async () => {
    mockFetch({
      'GET /api/guru/admin/students': { status: 200, body: [ani] },
      'POST /api/guru/admin/students/import': {
        status: 422,
        body: { errors: [{ line: 3, message: 'NISN harus berupa angka' }, { line: 5, message: 'NISN dobel dengan baris 2' }] },
      },
    })
    render(<Students />)
    await screen.findByText('Ani Lestari')
    await userEvent.upload(screen.getByLabelText('Berkas CSV'), csv())
    const t = await screen.findByRole('table', { name: 'Kesalahan impor' })
    expect(t.querySelectorAll('tbody tr')).toHaveLength(2)
    expect(t.textContent).toContain('NISN harus berupa angka')
    expect([...t.querySelectorAll('tbody tr')].map((r) => r.firstElementChild!.textContent)).toEqual(['3', '5'])
  })

  it('successfulImportReloadsList', async () => {
    const f = mockFetch({
      'GET /api/guru/admin/students': { status: 200, body: [ani] },
      'POST /api/guru/admin/students/import': { status: 200, body: { imported: 30 } },
    })
    render(<Students />)
    await screen.findByText('Ani Lestari')
    await userEvent.upload(screen.getByLabelText('Berkas CSV'), csv())
    expect((await screen.findByRole('status')).textContent).toBe('30 siswa diimpor')
    await waitFor(() => expect(f.mock.calls.filter(([, i]) => (i?.method ?? 'GET') === 'GET')).toHaveLength(2))
    const post = f.mock.calls.find(([, i]) => i?.method === 'POST')!
    expect((post[1]!.body as FormData).get('file')).toBeInstanceOf(File)
  })

  async function fillAddForm() {
    const u = userEvent.setup()
    await u.type(screen.getByLabelText('NISN'), '222')
    await u.type(screen.getByLabelText('Nama'), 'Budi')
    await u.type(screen.getByLabelText('Kelas'), 'XII IPA 1')
    await u.type(screen.getByLabelText('Password'), 'pw')
    await u.click(screen.getByRole('button', { name: 'Tambah siswa' }))
  }

  it('addStudentPostsFormAndReloads', async () => {
    const f = mockFetch({
      'GET /api/guru/admin/students': { status: 200, body: [ani] },
      'POST /api/guru/admin/students': {
        status: 201,
        body: { nisn: '222', name: 'Budi', className: 'XII IPA 1', active: true },
      },
    })
    render(<Students />)
    await screen.findByText('Ani Lestari')
    await fillAddForm()
    expect((await screen.findByRole('status')).textContent).toBe('Siswa ditambahkan')
    const post = f.mock.calls.find(([, i]) => i?.method === 'POST')!
    expect(JSON.parse(post[1]!.body as string)).toEqual({ nisn: '222', name: 'Budi', className: 'XII IPA 1', password: 'pw' })
    await waitFor(() => expect(f.mock.calls.filter(([, i]) => (i?.method ?? 'GET') === 'GET')).toHaveLength(2))
    expect((screen.getByLabelText('NISN') as HTMLInputElement).value).toBe('')
  })

  it('addStudentShowsDuplicateError', async () => {
    mockFetch({
      'GET /api/guru/admin/students': { status: 200, body: [ani] },
      'POST /api/guru/admin/students': { status: 422, body: { error: 'NISN sudah terdaftar' } },
    })
    render(<Students />)
    await screen.findByText('Ani Lestari')
    await fillAddForm()
    expect((await screen.findByRole('alert')).textContent).toBe('NISN sudah terdaftar')
    expect((screen.getByLabelText('NISN') as HTMLInputElement).value).toBe('222')
  })

  it('toggleUpdatesStatus', async () => {
    mockFetch({
      'GET /api/guru/admin/students': { status: 200, body: [ani] },
      'POST /api/guru/admin/students/1234567890/toggle': { status: 200, body: { active: false } },
    })
    render(<Students />)
    await screen.findByText('Aktif')
    await userEvent.click(screen.getByRole('button', { name: 'Nonaktifkan' }))
    await screen.findByText('Nonaktif')
    screen.getByRole('button', { name: 'Aktifkan' })
  })

  it('resetPasswordSendsNewPassword', async () => {
    const f = mockFetch({
      'GET /api/guru/admin/students': { status: 200, body: [ani] },
      'POST /api/guru/admin/students/1234567890/reset-password': { status: 204 },
    })
    render(<Students />)
    await screen.findByText('Ani Lestari')
    const u = userEvent.setup()
    await u.click(screen.getByRole('button', { name: 'Reset password' }))
    await u.type(screen.getByLabelText('Password baru untuk Ani Lestari (1234567890)'), 'newpass')
    await u.click(screen.getByRole('button', { name: 'Simpan' }))
    await screen.findByRole('status')
    const post = f.mock.calls.find(([, i]) => i?.method === 'POST')!
    expect(JSON.parse(post[1]!.body as string)).toEqual({ password: 'newpass' })
  })

  it('resetPasswordCanGenerate', async () => {
    const f = mockFetch({
      'GET /api/guru/admin/students': { status: 200, body: [ani] },
      'POST /api/guru/admin/students/1234567890/reset-password': { status: 204 },
    })
    render(<Students />)
    await screen.findByText('Ani Lestari')
    const u = userEvent.setup()
    await u.click(screen.getByRole('button', { name: 'Reset password' }))
    const form = screen.getByLabelText('Password baru untuk Ani Lestari (1234567890)').closest('form')!
    await u.click(within(form).getByRole('button', { name: 'Buat otomatis' }))
    await u.click(within(form).getByRole('button', { name: 'Simpan' }))
    await screen.findByRole('status')
    const post = f.mock.calls.find(([, i]) => i?.method === 'POST')!
    expect(JSON.parse(post[1]!.body as string).password).toMatch(/^[A-HJKMNP-Za-hjkmnp-z2-9]{10}$/)
  })

  describe('filter', () => {
    const three = [
      { nisn: '111', name: 'Ani', className: 'XII IPA 1', active: true },
      { nisn: '222', name: 'Budi', className: 'XII IPA 2', active: true },
      { nisn: '333', name: 'Cici', className: 'XII IPA 1', active: true },
    ]
    const names = () => [...screen.getByRole('table').querySelectorAll('tbody tr')].map((r) => r.children[1].textContent)
    const setup = async (rows = three) => {
      mockFetch({ 'GET /api/guru/admin/students': { status: 200, body: rows } })
      render(<Students />)
      await screen.findByText(rows[0].name)
      return userEvent.setup()
    }

    it('classFilterShowsOnlyThatClass', async () => {
      const u = await setup()
      await u.selectOptions(screen.getByLabelText('Filter kelas'), 'XII IPA 1')
      expect(names()).toEqual(['Ani', 'Cici'])
      screen.getByText('2 dari 3 siswa')
    })

    it('searchMatchesNameAndNisn', async () => {
      const u = await setup()
      const q = screen.getByLabelText('Cari nama atau NISN')
      await u.type(q, 'bud')
      expect(names()).toEqual(['Budi'])
      await u.clear(q)
      await u.type(q, '33')
      expect(names()).toEqual(['Cici'])
    })

    it('noMatchShowsEmptyMessage', async () => {
      const u = await setup()
      await u.selectOptions(screen.getByLabelText('Filter kelas'), 'XII IPA 2')
      await u.type(screen.getByLabelText('Cari nama atau NISN'), 'Ani')
      screen.getByText('Tidak ada siswa yang cocok')
      expect(screen.queryByText('Budi')).toBeNull()
    })

    it('classOptionsSortedNumerically', async () => {
      await setup([
        { nisn: '1', name: 'A', className: 'X 10', active: true },
        { nisn: '2', name: 'B', className: 'X 2', active: true },
      ])
      const opts = [...(screen.getByLabelText('Filter kelas') as HTMLSelectElement).options].map((o) => o.text)
      expect(opts).toEqual(['Semua kelas', 'X 2', 'X 10'])
    })
  })

  it('resetFormClearsPasswordWhenSwitchingStudent', async () => {
    const budi = { nisn: '222', name: 'Budi', className: 'XII IPA 1', active: true }
    mockFetch({ 'GET /api/guru/admin/students': { status: 200, body: [ani, budi] } })
    render(<Students />)
    await screen.findByText('Budi')
    const u = userEvent.setup()
    const resets = screen.getAllByRole('button', { name: 'Reset password' })
    await u.click(resets[0])
    const form = screen.getByLabelText('Password baru untuk Ani Lestari (1234567890)').closest('form')!
    await u.click(within(form).getByRole('button', { name: 'Buat otomatis' }))
    await u.click(resets[1])
    const pw = screen.getByLabelText('Password baru untuk Budi (222)') as HTMLInputElement
    expect(pw.value).toBe('')
    expect(pw.type).toBe('password')
  })

  it('studentTemplateLinkPresent', async () => {
    mockFetch({ 'GET /api/guru/admin/students': { status: 200, body: [] } })
    render(<Students />)
    const a = screen.getByRole('link', { name: 'Unduh template CSV' })
    expect(a.getAttribute('href')).toMatch(/templates\/template-siswa\.csv$/)
    expect(a.hasAttribute('download')).toBe(true)
  })
})
