import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockFetch } from '../test/mockFetch'
import ExamDetail from './ExamDetail'

const exam = (o = {}) => ({
  id: 'e1', title: 'UTS', subject: 'Matematika', start: '2026-11-20T07:30', end: '2026-11-20T09:30',
  startAt: 1, endAt: 2, startWib: '20/11/2026 07:30 WIB', endWib: '20/11/2026 09:30 WIB',
  status: 'DRAFT', version: 0, token: null, shuffleQuestions: false, shuffleOptions: false,
  className: null, questionCount: 3, ...o,
})
const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/exams/e1']}>
      <Routes><Route path="exams/:id" element={<ExamDetail />} /></Routes>
    </MemoryRouter>,
  )
const get = { 'GET /api/guru/exams/e1': { status: 200, body: exam() } }

afterEach(() => vi.restoreAllMocks())

describe('ExamDetail', () => {
  it('publishRefusalShowsServerMessage', async () => {
    mockFetch({ ...get, 'POST /api/guru/exams/e1/publish': { status: 422, body: { error: 'Ujian belum punya soal' } } })
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Terbitkan' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Ujian belum punya soal')
  })

  it('publishShowsTokenAndVersion', async () => {
    const f = mockFetch({
      ...get,
      'POST /api/guru/exams/e1/publish': { status: 200, body: exam({ status: 'PUBLISHED', version: 1, token: 'ABC123' }) },
    })
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Terbitkan' }))
    expect((await screen.findByRole('status')).textContent).toBe('Ujian diterbitkan, versi 1')
    expect(screen.getByLabelText('Token ujian').textContent).toBe('ABC123')
    const post = f.mock.calls.find(([, i]) => i?.method === 'POST')![1]!
    expect(post.body).toBe('{}')
  })

  it('regenerateAsksConfirmationAndUpdatesVersion', async () => {
    const f = mockFetch({
      'GET /api/guru/exams/e1': { status: 200, body: exam({ status: 'PUBLISHED', version: 1, token: 'OLD' }) },
      'POST /api/guru/exams/e1/regenerate-token': { status: 200, body: exam({ status: 'PUBLISHED', version: 2, token: 'NEW' }) },
    })
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    renderPage()
    const btn = await screen.findByRole('button', { name: 'Buat token baru' })
    await userEvent.click(btn)
    expect(confirm).toHaveBeenCalledWith('Token lama tidak berlaku lagi. Lanjutkan?')
    expect(screen.getByLabelText('Token ujian').textContent).toBe('OLD')
    expect(f.mock.calls.some(([, i]) => i?.method === 'POST')).toBe(false)
    await userEvent.click(btn)
    expect(await screen.findByText('NEW')).toBeTruthy()
    expect(screen.getByText(/Versi: 2/)).toBeTruthy()
  })

  it('tokenHiddenForDraftWithoutToken', async () => {
    mockFetch(get)
    renderPage()
    await screen.findByText('UTS')
    expect(screen.queryByLabelText('Token ujian')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Salin token' })).toBeNull()
  })

  it('copyGivesFeedbackAndHandlesClipboardFailure', async () => {
    mockFetch({ 'GET /api/guru/exams/e1': { status: 200, body: exam({ status: 'PUBLISHED', token: 'ABC123' }) } })
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'))
    Object.defineProperty(window, 'isSecureContext', { value: true, configurable: true })
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    Object.defineProperty(document, 'execCommand', { value: () => false, configurable: true })
    renderPage()
    const btn = await screen.findByRole('button', { name: 'Salin token' })
    await userEvent.click(btn)
    expect(writeText).toHaveBeenCalledWith('ABC123')
    expect((await screen.findByRole('status')).textContent).toBe('Token disalin')
    await userEvent.click(btn)
    expect((await screen.findByRole('alert')).textContent).toBe('Gagal menyalin otomatis. Token sudah dipilih, tekan Ctrl+C.')
    expect(window.getSelection()?.toString()).toBe('ABC123')
  })

  it('unpublishSendsEmptyBodyAndKeepsToken', async () => {
    const f = mockFetch({
      'GET /api/guru/exams/e1': { status: 200, body: exam({ status: 'PUBLISHED', version: 1, token: 'T' }) },
      'POST /api/guru/exams/e1/unpublish': { status: 200, body: exam({ status: 'DRAFT', version: 1, token: 'T' }) },
    })
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Batalkan terbit' }))
    expect(await screen.findByRole('button', { name: 'Terbitkan' })).toBeTruthy()
    expect(screen.getByLabelText('Token ujian').textContent).toBe('T')
    const post = f.mock.calls.find(([, i]) => i?.method === 'POST')![1]!
    expect(post.body).toBe('{}')
  })

  const published = { 'POST /api/guru/exams/e1/publish': { status: 200, body: exam({ status: 'PUBLISHED', version: 1, token: 'Ujian2026' }) } }
  const postBody = (f: ReturnType<typeof mockFetch>) => f.mock.calls.find(([, i]) => i?.method === 'POST')![1]!.body

  it('customTokenSentOnPublish', async () => {
    const f = mockFetch({ ...get, ...published })
    renderPage()
    const input = await screen.findByLabelText('Token ujian (opsional)')
    expect(input.getAttribute('autocomplete')).toBe('off')
    await userEvent.type(input, '  Ujian2026 ')
    await userEvent.click(screen.getByRole('button', { name: 'Terbitkan' }))
    expect(await screen.findByText('Ujian2026')).toBeTruthy()
    expect(postBody(f)).toBe('{"token":"Ujian2026"}')
    expect((screen.getByLabelText('Token ujian (opsional)') as HTMLInputElement).value).toBe('')
  })

  it('emptyTokenSendsEmptyBody', async () => {
    const f = mockFetch({ ...get, ...published })
    renderPage()
    await userEvent.type(await screen.findByLabelText('Token ujian (opsional)'), '   ')
    await userEvent.click(screen.getByRole('button', { name: 'Terbitkan' }))
    await screen.findByText('Ujian2026')
    expect(postBody(f)).toBe('{}')
  })

  it('shortTokenShowsWarningButAllowsSubmit', async () => {
    const f = mockFetch({ ...get, ...published })
    renderPage()
    await userEvent.type(await screen.findByLabelText('Token ujian (opsional)'), 'abc123')
    expect(screen.getByRole('status').textContent).toBe('Token pendek lebih mudah ditebak')
    await userEvent.click(screen.getByRole('button', { name: 'Terbitkan' }))
    await screen.findByText('Ujian2026')
    expect(postBody(f)).toBe('{"token":"abc123"}')
  })

  it('serverTokenErrorShown', async () => {
    mockFetch({ ...get, 'POST /api/guru/exams/e1/publish': { status: 422, body: { error: 'Token harus 6 sampai 32 karakter tanpa spasi' } } })
    renderPage()
    await userEvent.type(await screen.findByLabelText('Token ujian (opsional)'), 'ab')
    await userEvent.click(screen.getByRole('button', { name: 'Terbitkan' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Token harus 6 sampai 32 karakter tanpa spasi')
  })

  it('networkErrorShowsIndonesianMessage', async () => {
    mockFetch({ 'GET /api/guru/exams/e1': { status: 200, body: exam({ status: 'PUBLISHED', token: 'T' }) } })
    renderPage()
    const btn = await screen.findByRole('button', { name: 'Batalkan terbit' })
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch')) as typeof fetch
    await userEvent.click(btn)
    expect((await screen.findByRole('alert')).textContent).toBe('Tidak dapat terhubung ke server')
  })
})
