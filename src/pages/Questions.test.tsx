import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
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
// MathLive cannot run in jsdom: a stand-in with the same small API the formula pad uses
vi.mock('mathlive', () => {
  class MathfieldElement extends HTMLElement {
    static fontsDirectory: string | null = './fonts/'
    static soundsDirectory: string | null = './sounds/'
    value = ''
    mathVirtualKeyboardPolicy = ''
    getValue() { return this.value }
    executeCommand([, t]: [string, string]) {
      this.value += t.replace('#@', '').replace(/#\?/g, '\\placeholder{}')
      return true
    }
  }
  customElements.define('math-field', MathfieldElement)
  return { MathfieldElement }
})

/** Replaces a formula field's content the way a paste does: `$...$` becomes formula blocks. */
const fill = (label: string, text: string) => {
  const el = screen.getByLabelText(label)
  el.replaceChildren()
  fireEvent.paste(el, { clipboardData: { getData: () => text } })
  return el
}
const pad = async () => (await screen.findByLabelText('Isi rumus')) as HTMLElement & { value: string }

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

  it('toolbarKeyOpensPadAndInsertsFormulaBlockIntoLastFocusedField', async () => {
    const f = mockFetch({ ...base(), 'POST /api/guru/exams/e1/questions': { status: 201, body: q } })
    renderPage()
    await userEvent.type(await screen.findByLabelText('Teks soal'), 'Hitung')
    const opt = screen.getByLabelText('Opsi A')
    fireEvent.focus(opt)
    await userEvent.click(screen.getByRole('button', { name: 'Sisipkan akar' }))
    expect(screen.getByRole('dialog', { name: 'Rumus' })).toBeTruthy()
    const mf = await pad()
    expect(mf.value).toBe('\\sqrt{}')
    mf.value = '\\sqrt{x}'
    await userEvent.click(screen.getByRole('button', { name: 'Sisipkan rumus' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    // the option shows the rendered root, not its LaTeX
    expect(opt.querySelector('.math-chip .katex')).not.toBeNull()
    expect(opt.querySelectorAll('.math-chip').length).toBe(1)
    await userEvent.type(screen.getByLabelText('Opsi B'), 'y')
    await userEvent.click(screen.getByLabelText('Kunci opsi B'))
    await userEvent.click(screen.getByRole('button', { name: 'Simpan soal' }))
    await waitFor(() => expect(f.mock.calls.some(([, i]) => i?.method === 'POST')).toBe(true))
    const fd = f.mock.calls.find(([, i]) => i?.method === 'POST')![1]!.body as FormData
    expect(fd.get('text')).toBe('Hitung')
    expect(fd.getAll('option_text')).toEqual(['$\\sqrt{x}$', 'y'])
  })

  it('padRefusesEmptyBoxesAndFormulasThePhoneRefuses', async () => {
    mockFetch(base())
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Sisipkan pecahan' }))
    const mf = await pad()
    await userEvent.click(screen.getByRole('button', { name: 'Sisipkan rumus' }))
    expect(screen.getByRole('alert').textContent).toContain('Isi dulu semua kotak kosong')
    mf.value = '\\def\\a{1}\\a'
    await userEvent.click(screen.getByRole('button', { name: 'Sisipkan rumus' }))
    expect(screen.getByRole('alert').textContent).toContain('tidak akan tampil di HP siswa')
    mf.value = '\\frac{1}{'
    await userEvent.click(screen.getByRole('button', { name: 'Sisipkan rumus' }))
    expect(screen.getByRole('alert').textContent).toContain('tidak bisa ditampilkan')
    expect(screen.getByLabelText('Teks soal').querySelector('.math-chip')).toBeNull()
  })

  it('clickingAFormulaBlockEditsOrRemovesIt', async () => {
    mockFetch(base())
    renderPage()
    await screen.findByLabelText('Teks soal')
    const text = fill('Teks soal', 'Nilai $x^{2}$ adalah')
    const preview = screen.getByRole('region', { name: 'Pratinjau soal' })
    await userEvent.click(text.querySelector('.math-chip')!)
    const mf = await pad()
    expect(mf.value).toBe('x^{2}')
    mf.value = 'x^{3}'
    await userEvent.click(screen.getByRole('button', { name: 'Simpan rumus' }))
    expect((text.querySelector('.math-chip') as HTMLElement).dataset.tex).toBe('x^{3}')
    await userEvent.click(text.querySelector('.math-chip')!)
    await pad()
    await userEvent.click(screen.getByRole('button', { name: 'Hapus rumus' }))
    expect(text.querySelector('.math-chip')).toBeNull()
    expect(preview.querySelector('.katex')).toBeNull()
  })

  it('topBarGoesBackToTheExam', async () => {
    mockFetch(base())
    renderPage()
    const bar = await screen.findByRole('region', { name: 'Aksi soal' })
    expect(within(bar).getByRole('link', { name: 'Kembali' }).getAttribute('href')).toBe('/exams/e1')
    expect(within(bar).getByRole('button', { name: 'Simpan soal' })).toBeTruthy()
  })

  it('backWithUnsavedInputAsksFirst', async () => {
    mockFetch(base())
    renderPage()
    await userEvent.type(await screen.findByLabelText('Teks soal'), 'Belum disimpan')
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false)
    await userEvent.click(screen.getByRole('link', { name: 'Kembali' }))
    expect(confirm).toHaveBeenCalledWith('Isian soal belum disimpan dan akan hilang. Lanjutkan?')
    expect(screen.getByLabelText('Teks soal').textContent).toContain('Belum disimpan') // still on the page
    confirm.mockRestore()
  })

  it('cancelClearsTheFormAfterConfirmingUnsavedInput', async () => {
    mockFetch(base())
    renderPage()
    const bar = await screen.findByRole('region', { name: 'Aksi soal' })
    expect(within(bar).getByRole('button', { name: 'Batal' })).toBeDisabled() // nothing to cancel yet
    await userEvent.type(screen.getByLabelText('Teks soal'), 'Draf')
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    await userEvent.click(within(bar).getByRole('button', { name: 'Batal' }))
    expect(screen.getByLabelText('Teks soal').textContent).toContain('Draf')
    await userEvent.click(within(bar).getByRole('button', { name: 'Batal' }))
    expect(screen.getByLabelText('Teks soal').textContent).not.toContain('Draf')
    confirm.mockRestore()
  })

  it('cancelEditGoesBackToAddingWithoutAskingWhenNothingChanged', async () => {
    mockFetch(base())
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Ubah soal 1' }))
    const bar = screen.getByRole('region', { name: 'Aksi soal' })
    expect(within(bar).getByRole('button', { name: 'Simpan perubahan' })).toBeTruthy()
    const confirm = vi.spyOn(window, 'confirm')
    await userEvent.click(within(bar).getByRole('button', { name: 'Batal' }))
    expect(confirm).not.toHaveBeenCalled()
    expect(within(bar).getByRole('button', { name: 'Simpan soal' })).toBeTruthy()
    confirm.mockRestore()
  })

  it('emptyFieldsAreRefusedBeforeSending', async () => {
    const f = mockFetch(base())
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Simpan soal' }))
    expect(await screen.findByText('Teks soal wajib diisi')).toBeTruthy()
    await userEvent.type(screen.getByLabelText('Teks soal'), 'S')
    await userEvent.click(screen.getByRole('button', { name: 'Simpan soal' }))
    expect(await screen.findByText('Semua opsi jawaban wajib diisi')).toBeTruthy()
    expect(f.mock.calls.some(([, i]) => i?.method === 'POST')).toBe(false)
  })

  it('previewRendersFormulaAndOptionsLikeThePhone', async () => {
    mockFetch(base())
    renderPage()
    await screen.findByLabelText('Teks soal')
    fill('Teks soal', 'Nilai $x^{2}$ adalah')
    fill('Opsi A', '$\\sqrt{4}$')
    const preview = screen.getByRole('region', { name: 'Pratinjau soal' })
    expect(preview.querySelectorAll('.katex').length).toBe(2)
    expect(within(preview).getByText('A')).toBeTruthy()
  })

  it('previewWarnsAboutFormulasThePhoneWillNotRender', async () => {
    mockFetch(base())
    renderPage()
    const preview = screen.getByRole('region', { name: 'Pratinjau soal' })
    await screen.findByLabelText('Teks soal')
    fill('Teks soal', 'Nilai $x^{2}$')
    expect(within(preview).queryByRole('status')).toBeNull()
    fill('Opsi B', '$\\def\\a{1}\\a$')
    const warn = within(preview).getByRole('status')
    expect(warn.textContent).toContain('Opsi B')
    expect(warn.textContent).toContain('$\\def\\a{1}\\a$')
    expect(warn.textContent).not.toContain('Soal:')
  })

  it('editingAQuestionShowsItsFormulasAsBlocks', async () => {
    const withMath = { ...q, text: 'Akar dari $\\sqrt{9}$?' }
    mockFetch({ ...base(), 'GET /api/guru/exams/e1/questions': { status: 200, body: [withMath] } })
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Ubah soal 1' }))
    const text = screen.getByLabelText('Teks soal')
    expect((text.querySelector('.math-chip') as HTMLElement).dataset.tex).toBe('\\sqrt{9}')
    expect(text.textContent).toContain('Akar dari')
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
