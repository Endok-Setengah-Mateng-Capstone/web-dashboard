import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Readiness from './Readiness'
import { mockFetch } from '../test/mockFetch'

const body = {
  ready: 1, total: 3,
  rows: [
    { nisn: '1', name: 'Ani', className: 'XII IPA 1', status: 'SIAP', version: 3, alertDeviceShort: null },
    { nisn: '2', name: 'Budi', className: 'XII IPA 1', status: 'BELUM', version: null, alertDeviceShort: 'abc123' },
    { nisn: '3', name: 'Cici', className: 'XII IPA 1', status: 'VERSI_LAMA', version: 2, alertDeviceShort: null },
  ],
}
const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/exams/e1/readiness']}>
      <Routes><Route path="exams/:id/readiness" element={<Readiness />} /></Routes>
    </MemoryRouter>,
  )

afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('Readiness', () => {
  it('readinessSummaryAndAlertShown', async () => {
    mockFetch({ 'GET /api/guru/exams/e1/readiness': { status: 200, body } })
    renderPage()
    expect(await screen.findByText('1/3 siap')).toBeInTheDocument()
    expect(screen.getByText('SIAP')).toBeInTheDocument()
    expect(screen.getByText('VERSI LAMA')).toBeInTheDocument()
    expect(screen.getByText('BELUM')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Dipakai di perangkat lain (abc123)')
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('resetDeviceConfirmsThenRefetches', async () => {
    const f = mockFetch({
      'GET /api/guru/exams/e1/readiness': { status: 200, body },
      'POST /api/guru/exams/e1/students/2/reset-device': { status: 204 },
    })
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true)
    renderPage()
    const btn = await screen.findByRole('button', { name: 'Izinkan perangkat baru untuk Budi' })
    await userEvent.click(btn)
    expect(confirm).toHaveBeenCalledTimes(1)
    expect(f).toHaveBeenCalledTimes(1)
    await userEvent.click(btn)
    const post = f.mock.calls.find((c) => c[1]?.method === 'POST')!
    expect(post[1]?.body).toBe('{}')
    await vi.waitFor(() => expect(f.mock.calls.filter((c) => !c[1]?.method || c[1].method === 'GET')).toHaveLength(2))
  })

  it('resetFailureShowsServerMessage', async () => {
    mockFetch({
      'GET /api/guru/exams/e1/readiness': { status: 200, body },
      'POST /api/guru/exams/e1/students/2/reset-device': { status: 404, body: { error: 'Siswa tidak ditemukan' } },
    })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: 'Izinkan perangkat baru untuk Budi' }))
    expect(await screen.findByText('Siswa tidak ditemukan')).toBeInTheDocument()
  })

  it('pollsEveryTenSecondsAndKeepsDataOnError', async () => {
    vi.useFakeTimers()
    mockFetch({ 'GET /api/guru/exams/e1/readiness': { status: 200, body } })
    renderPage()
    await act(() => vi.advanceTimersByTimeAsync(0))
    const f = mockFetch({ 'GET /api/guru/exams/e1/readiness': { status: 500, body: { error: 'x' } } })
    await act(() => vi.advanceTimersByTimeAsync(9999))
    expect(f).toHaveBeenCalledTimes(0)
    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(f).toHaveBeenCalledTimes(1)
    expect(screen.getByText('1/3 siap')).toBeInTheDocument()
    expect(screen.getByText('Gagal memuat, mencoba lagi')).toBeInTheDocument()
  })
})
