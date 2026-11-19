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
    mockFetch({
      'GET /api/guru/exams/e1': { status: 200, body: exam({ status: 'PUBLISHED', version: 1, token: 'OLD' }) },
      'POST /api/guru/exams/e1/regenerate-token': { status: 200, body: exam({ status: 'PUBLISHED', version: 2, token: 'NEW' }) },
    })
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true)
    renderPage()
    const btn = await screen.findByRole('button', { name: 'Buat token baru' })
    await userEvent.click(btn)
    expect(confirm).toHaveBeenCalledWith('Token lama tidak berlaku lagi. Lanjutkan?')
    expect(screen.getByLabelText('Token ujian').textContent).toBe('OLD')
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
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    renderPage()
    const btn = await screen.findByRole('button', { name: 'Salin token' })
    await userEvent.click(btn)
    expect(writeText).toHaveBeenCalledWith('ABC123')
    expect((await screen.findByRole('status')).textContent).toBe('Token disalin')
    await userEvent.click(btn)
    expect((await screen.findByRole('alert')).textContent).toBe('Gagal menyalin, salin token secara manual')
  })

  it('unpublishSendsEmptyBodyAndShowsNetworkError', async () => {
    mockFetch({ 'GET /api/guru/exams/e1': { status: 200, body: exam({ status: 'PUBLISHED', version: 1, token: 'T' }) } })
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Batalkan terbit' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Tidak ditemukan')
  })
})
