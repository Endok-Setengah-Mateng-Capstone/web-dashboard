import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { mockFetch, type MockRoutes } from '../test/mockFetch'
import Questions from './Questions'

const exam = (status: string) => ({ id: 'e1', title: 'UTS', status })
const q = {
  id: 'q1', no: 1, text: 'Hasil 2+3?', qtype: 'SINGLE', points: 2.5, hasImage: true,
  options: [{ id: 'o1', text: '4', isCorrect: false }, { id: 'o2', text: '5', isCorrect: true }],
}
const base = (status = 'DRAFT'): MockRoutes => ({
  'GET /api/guru/exams/e1': { status: 200, body: exam(status) },
  'GET /api/guru/exams/e1/questions': { status: 200, body: [q] },
})
const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/exams/e1/questions']}>
      <Routes><Route path="exams/:id/questions" element={<Questions />} /></Routes>
    </MemoryRouter>,
  )

describe('Questions', () => {
  it('showsCardWithCommaPointsAndImageAlt', async () => {
    mockFetch(base())
    renderPage()
    await screen.findByText(/2,5 poin/)
    expect(screen.getByAltText('Gambar soal 1').getAttribute('src')).toBe('/api/guru/questions/q1/image')
  })

  it('singleTypeUsesRadioMultiUsesCheckbox', async () => {
    mockFetch(base())
    renderPage()
    expect(await screen.findByLabelText('Kunci opsi A')).toHaveProperty('type', 'radio')
    await userEvent.selectOptions(screen.getByLabelText('Tipe soal'), 'MULTI')
    expect(screen.getByLabelText('Kunci opsi A')).toHaveProperty('type', 'checkbox')
  })

  it('oversizeImageRejectedBeforeUpload', async () => {
    const f = mockFetch(base())
    renderPage()
    const input = await screen.findByLabelText(/^Gambar \(opsional/)
    await userEvent.upload(input, new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Gambar maksimal 5 MB')
    expect(f.mock.calls.every(([, i]) => i?.method !== 'POST')).toBe(true)
  })

  it('fourMbImageAllowed', async () => {
    const f = mockFetch({ ...base(), 'POST /api/guru/exams/e1/questions': { status: 201, body: q } })
    renderPage()
    const u = userEvent.setup()
    const input = await screen.findByLabelText(/^Gambar \(opsional/)
    const photo = new File([new Uint8Array(4 * 1024 * 1024)], 'foto.png', { type: 'image/png' })
    await u.upload(input, photo)
    expect(screen.queryByRole('alert')).toBeNull()
    await u.type(screen.getByLabelText('Teks soal'), 'Soal?')
    await u.type(screen.getByLabelText('Opsi A'), 'x')
    await u.type(screen.getByLabelText('Opsi B'), 'y')
    await u.click(screen.getByLabelText('Kunci opsi A'))
    await u.click(screen.getByRole('button', { name: 'Simpan soal' }))
    await waitFor(() => expect(f.mock.calls.some(([, i]) => i?.method === 'POST')).toBe(true))
    const post = f.mock.calls.find(([, i]) => i?.method === 'POST')!
    expect((post[1]!.body as FormData).get('image')).toBe(photo)
  })

  it('wrongImageTypeRejectedBeforeUpload', async () => {
    const f = mockFetch(base())
    renderPage()
    const input = await screen.findByLabelText(/^Gambar \(opsional/)
    await userEvent.setup({ applyAccept: false }).upload(input, new File(['x'], 'a.exe', { type: 'application/octet-stream' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Gambar harus JPEG atau PNG')
    expect(f.mock.calls.every(([, i]) => i?.method !== 'POST')).toBe(true)
  })

  it('importWithoutFileAfterSuccessAsksForFileAndSendsNothing', async () => {
    const f = mockFetch({ ...base(), 'POST /api/guru/exams/e1/questions/import': { status: 200, body: { imported: 1 } } })
    renderPage()
    await userEvent.upload(await screen.findByLabelText('Berkas soal'), new File(['x'], 'a.csv', { type: 'text/csv' }))
    await userEvent.click(screen.getByRole('button', { name: 'Impor' }))
    await screen.findByText('1 soal berhasil diimpor')
    await userEvent.click(screen.getByRole('button', { name: 'Impor' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Pilih berkas soal dulu')
    expect(f.mock.calls.filter(([, i]) => i?.method === 'POST')).toHaveLength(1)
  })

  it('submitSendsFormDataFieldsMatchingContract', async () => {
    const f = mockFetch({ ...base(), 'POST /api/guru/exams/e1/questions': { status: 201, body: q } })
    renderPage()
    await userEvent.type(await screen.findByLabelText('Teks soal'), 'Soal baru')
    await userEvent.selectOptions(screen.getByLabelText('Tipe soal'), 'MULTI')
    await userEvent.clear(screen.getByLabelText('Bobot (poin)'))
    await userEvent.type(screen.getByLabelText('Bobot (poin)'), '2.5')
    await userEvent.type(screen.getByLabelText('Opsi A'), 'x')
    await userEvent.type(screen.getByLabelText('Opsi B'), 'y')
    await userEvent.click(screen.getByLabelText('Kunci opsi B'))
    await userEvent.click(screen.getByRole('button', { name: 'Simpan soal' }))
    await waitFor(() => expect(f.mock.calls.some(([, i]) => i?.method === 'POST')).toBe(true))
    const fd = f.mock.calls.find(([, i]) => i?.method === 'POST')![1]!.body as FormData
    expect(fd.get('text')).toBe('Soal baru')
    expect(fd.get('qtype')).toBe('MULTI')
    expect(fd.get('points')).toBe('2.5')
    expect(fd.getAll('option_text')).toEqual(['x', 'y'])
    expect(fd.getAll('correct')).toEqual(['1'])
  })

  it('serverValidationMessageShown', async () => {
    mockFetch({ ...base(), 'POST /api/guru/exams/e1/questions': { status: 422, body: { error: 'Soal pilihan tunggal harus punya tepat satu kunci' } } })
    renderPage()
    await userEvent.type(await screen.findByLabelText('Teks soal'), 'S')
    await userEvent.type(screen.getByLabelText('Opsi A'), 'x')
    await userEvent.type(screen.getByLabelText('Opsi B'), 'y')
    await userEvent.click(screen.getByRole('button', { name: 'Simpan soal' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Soal pilihan tunggal harus punya tepat satu kunci')
  })

  it('csvImportErrorsShown', async () => {
    mockFetch({
      ...base(),
      'POST /api/guru/exams/e1/questions/import': { status: 422, body: { errors: [{ line: 4, message: 'Kunci E tidak ada pada pilihan' }] } },
    })
    renderPage()
    await userEvent.upload(await screen.findByLabelText('Berkas soal'), new File(['x'], 'a.csv', { type: 'text/csv' }))
    await userEvent.click(screen.getByRole('button', { name: 'Impor' }))
    await screen.findByText('Kunci E tidak ada pada pilihan')
    expect(within(screen.getByRole('table')).getByText('4')).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toBe('Impor gagal, periksa baris berikut.')
  })

  it('docxImportUsesWordRouteAndNumbersErrorsBySoal', async () => {
    const f = mockFetch({
      ...base(),
      'POST /api/guru/exams/e1/questions/import-docx': { status: 422, body: { errors: [{ line: 2, message: 'Kunci jawaban wajib diisi' }] } },
    })
    renderPage()
    await userEvent.upload(await screen.findByLabelText('Berkas soal'), new File(['x'], 'Soal.DOCX'))
    await userEvent.click(screen.getByRole('button', { name: 'Impor' }))
    await screen.findByText('Kunci jawaban wajib diisi')
    const table = screen.getByRole('table')
    expect(within(table).getByRole('columnheader', { name: 'Soal' })).toBeTruthy()
    expect(within(table).getByText('2')).toBeTruthy()
    expect(f.mock.calls.some(([u, i]) => i?.method === 'POST' && String(u).endsWith('/questions/import'))).toBe(false)
  })

  it('templateLinksPointToBundledFiles', async () => {
    mockFetch(base())
    renderPage()
    const word = await screen.findByRole('link', { name: 'Unduh template Word' })
    expect(word.getAttribute('href')).toMatch(/templates\/template-soal\.docx$/)
    expect(word.hasAttribute('download')).toBe(true)
    const csv = screen.getByRole('link', { name: 'Unduh template CSV' })
    expect(csv.getAttribute('href')).toMatch(/templates\/template-soal\.csv$/)
  })

  it('mathToolbarInsertsAtCursorOfLastFocusedField', async () => {
    mockFetch(base())
    renderPage()
    const opt = await screen.findByLabelText('Opsi A')
    await userEvent.type(opt, 'x = ')
    await userEvent.click(screen.getByRole('button', { name: 'Sisipkan pecahan' }))
    expect((opt as HTMLInputElement).value).toBe('x = $\\frac{a}{b}$')
    const text = screen.getByLabelText('Teks soal')
    await userEvent.type(text, 'Hitung')
    await userEvent.click(screen.getByRole('button', { name: 'Sisipkan akar' }))
    expect((text as HTMLTextAreaElement).value).toBe('Hitung$\\sqrt{x}$')
  })

  it('previewRendersFormulaAndOptionsLikeThePhone', async () => {
    mockFetch(base())
    renderPage()
    fireEvent.change(await screen.findByLabelText('Teks soal'), { target: { value: 'Nilai $x^{2}$ adalah' } })
    fireEvent.change(screen.getByLabelText('Opsi A'), { target: { value: '$\\sqrt{4}$' } })
    const preview = screen.getByRole('region', { name: 'Pratinjau soal' })
    expect(preview.querySelectorAll('.katex').length).toBe(2)
    expect(within(preview).getByText('A')).toBeTruthy()
  })

  it('previewWarnsAboutFormulasThePhoneWillNotRender', async () => {
    mockFetch(base())
    renderPage()
    const preview = screen.getByRole('region', { name: 'Pratinjau soal' })
    fireEvent.change(await screen.findByLabelText('Teks soal'), { target: { value: 'Nilai $x^{2}$' } })
    expect(within(preview).queryByRole('status')).toBeNull()
    fireEvent.change(screen.getByLabelText('Opsi B'), { target: { value: '$\\def\\a{1}\\a$' } })
    const warn = within(preview).getByRole('status')
    expect(warn.textContent).toContain('Opsi B')
    expect(warn.textContent).toContain('$\\def\\a{1}\\a$')
    expect(warn.textContent).not.toContain('Soal:')
  })

  it('questionListFlagsSavedQuestionWithRefusedFormula', async () => {
    const bad = { ...q, text: 'Hitung $\\romannumeral 5000$' }
    mockFetch({ ...base(), 'GET /api/guru/exams/e1/questions': { status: 200, body: [bad] } })
    renderPage()
    const card = (await screen.findByText(/Ubah soal 1/)).closest('li')!
    expect(within(card).getByRole('status').textContent).toContain('tidak akan tampil di HP siswa')
  })

  it('publishedExamShowsVersionWarning', async () => {
    mockFetch(base('PUBLISHED'))
    renderPage()
    await screen.findByText('Mengubah soal akan menerbitkan versi baru; siswa akan mengunduh ulang')
  })

  it('offlineShowsIndonesianMessage', async () => {
    globalThis.fetch = (() => Promise.reject(new TypeError('x'))) as typeof fetch
    renderPage()
    expect((await screen.findByRole('alert')).textContent).toBe('Tidak dapat terhubung ke server')
  })
})
