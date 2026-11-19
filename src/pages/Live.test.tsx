import { act, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Live from './Live'
import { mockFetch } from '../test/mockFetch'

const body = {
  generatedAtWib: '20/11/2026 07:45 WIB',
  rows: [
    { nisn: '1', name: 'Ani', className: 'XII IPA 1', violationCount: 3, lastCategory: 'APP_EXIT', lastSeenWib: '20/11/2026 07:44 WIB', contact: 'TERPUTUS' },
    { nisn: '2', name: 'Budi', className: 'XII IPA 1', violationCount: 0, lastCategory: null, lastSeenWib: null, contact: 'TIDAK_PERNAH' },
    { nisn: '3', name: 'Cici', className: 'XII IPA 1', violationCount: 0, lastCategory: null, lastSeenWib: null },
  ],
}
const renderLive = () =>
  render(
    <MemoryRouter initialEntries={['/exams/e1/live']}>
      <Routes><Route path="exams/:id/live" element={<Live />} /></Routes>
    </MemoryRouter>,
  )
const flush = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

describe('Live', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('livePollsEveryFiveSeconds', async () => {
    const f = mockFetch({ 'GET /api/guru/exams/e1/live': { status: 200, body } })
    renderLive()
    await flush(0)
    expect(f).toHaveBeenCalledTimes(1)
    await flush(10000)
    expect(f).toHaveBeenCalledTimes(3)
    expect(screen.getByText('Data tertunda bila siswa offline')).toBeInTheDocument()
    expect(screen.getByText('Terputus')).toBeInTheDocument()
    expect(screen.getByText('Tidak pernah terhubung')).toBeInTheDocument()
    expect(screen.getByTitle('APP_EXIT')).toHaveTextContent('Pelanggaran: Keluar aplikasi')
    expect(screen.getAllByText(/Terputus|Terhubung|Tidak pernah terhubung/)).toHaveLength(2)
    expect(screen.getAllByRole('row').map((r) => r.textContent).join()).toMatch(/Ani.*Budi.*Cici/)
  })

  it('failedPollKeepsLastDataAndShowsWarning', async () => {
    mockFetch({ 'GET /api/guru/exams/e1/live': { status: 200, body } })
    renderLive()
    await flush(0)
    expect(screen.getByText('Ani')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
    const f = mockFetch({ 'GET /api/guru/exams/e1/live': { status: 500, body: { error: 'x' } } })
    await flush(5000)
    expect(screen.getByRole('alert')).toHaveTextContent('Gagal memuat, mencoba lagi')
    expect(screen.getByText('Ani')).toBeInTheDocument()
    await flush(5000)
    expect(f).toHaveBeenCalledTimes(2)
  })

  it('pollingStopsOnUnmount', async () => {
    const f = mockFetch({ 'GET /api/guru/exams/e1/live': { status: 200, body } })
    const { unmount } = renderLive()
    await flush(0)
    unmount()
    await flush(20000)
    expect(f).toHaveBeenCalledTimes(1)
  })

  it('skipsTickWhileRequestInFlight', async () => {
    const f = vi.fn(() => new Promise<Response>(() => {}))
    globalThis.fetch = f as unknown as typeof fetch
    renderLive()
    await flush(20000)
    expect(f).toHaveBeenCalledTimes(1)
  })
})

describe('Live path change', () => {
  afterEach(() => vi.useRealTimers())
  it('pathChangeResetsData', async () => {
    vi.useFakeTimers()
    mockFetch({
      'GET /api/guru/exams/e1/live': { status: 200, body },
      'GET /api/guru/exams/e2/live': { status: 200, body: { generatedAtWib: 'x', rows: [] } },
    })
    function Go() {
      const nav = useNavigate()
      return <button onClick={() => nav('/exams/e2/live')}>go</button>
    }
    render(
      <MemoryRouter initialEntries={['/exams/e1/live']}>
        <Go />
        <Routes><Route path="exams/:id/live" element={<Live />} /></Routes>
      </MemoryRouter>,
    )
    await flush(0)
    expect(screen.getByText('Ani')).toBeInTheDocument()
    globalThis.fetch = vi.fn(() => new Promise<Response>(() => {})) as unknown as typeof fetch
    await act(async () => screen.getByText('go').click())
    expect(screen.queryByText('Ani')).toBeNull()
  })
})
