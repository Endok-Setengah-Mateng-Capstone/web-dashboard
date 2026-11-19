import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import CategoryBadge from '../components/CategoryBadge'
import { mockFetch } from '../test/mockFetch'
import Review from './Review'
import ReviewStudent from './ReviewStudent'

const row = (o: object = {}) => ({
  id: 'r1', startedAtWib: '20/11/2026 07:41 WIB', nisn: '123', name: 'Ani', className: 'XII IPA 1',
  category: 'APP_EXIT', isViolation: true, durationMs: 65000, questionNo: 3, ...o,
})
const renderReview = () =>
  render(
    <MemoryRouter initialEntries={['/exams/e1/review']}>
      <Routes><Route path="exams/:id/review" element={<Review />} /></Routes>
    </MemoryRouter>,
  )

describe('Review', () => {
  it('scriptNameRenderedAsText', async () => {
    mockFetch({ 'GET /api/guru/exams/e1/review': { status: 200, body: [row({ name: '<script>alert(1)</script>' })] } })
    renderReview()
    expect(await screen.findByText('<script>alert(1)</script>')).toBeInTheDocument()
    expect(document.querySelector('script')).toBeNull()
    expect(screen.getByText('1:05')).toBeInTheDocument()
  })

  it('filtersSentAsQueryString', async () => {
    const f = mockFetch({ 'GET /api/guru/exams/e1/review': { status: 200, body: [] } })
    renderReview()
    await screen.findByText(/Belum ada/)
    await userEvent.type(screen.getByLabelText('NISN'), '12 3')
    await userEvent.selectOptions(screen.getByLabelText('Kategori'), 'COPY_PASTE')
    await userEvent.click(screen.getByLabelText('Hanya pelanggaran'))
    const last = String(f.mock.calls.at(-1)![0])
    expect(last).toBe('/api/guru/exams/e1/review?nisn=12+3&category=COPY_PASTE&onlyViolations=1')
    expect(screen.getByRole('link', { name: 'Unduh CSV' })).toHaveAttribute('href', '/api/guru/exams/e1/review.csv')
  })

  it('showsServerError', async () => {
    mockFetch({ 'GET /api/guru/exams/e1/review': { status: 403, body: { error: 'Tidak boleh' } } })
    renderReview()
    expect(await screen.findByRole('alert')).toHaveTextContent('Tidak boleh')
  })

  it('errorAfterFilterChangeClearsOldRows', async () => {
    let fail = false
    globalThis.fetch = (async () =>
      fail
        ? new Response(JSON.stringify({ error: 'Gagal' }), { status: 500, headers: { 'Content-Type': 'application/json' } })
        : new Response(JSON.stringify([row({ name: 'Budi' })]), { status: 200 })) as typeof fetch
    renderReview()
    await screen.findByText('Budi')
    fail = true
    await userEvent.click(screen.getByLabelText('Hanya pelanggaran'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Gagal')
    expect(screen.queryByText('Budi')).toBeNull()
  })

  it('studentPageShowsCountsAndTimeline', async () => {
    mockFetch({
      'GET /api/guru/exams/e1/review/123': {
        status: 200,
        body: { nisn: '123', name: 'Ani', className: 'XII IPA 1', counts: { APP_EXIT: 2 }, timeline: [row()] },
      },
    })
    render(
      <MemoryRouter initialEntries={['/exams/e1/review/123']}>
        <Routes><Route path="exams/:id/review/:nisn" element={<ReviewStudent />} /></Routes>
      </MemoryRouter>,
    )
    expect(await screen.findByText('Ani', { exact: false })).toBeInTheDocument()
    expect(screen.getByText('Sistem hanya mencatat. Keputusan ada di guru.')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })
})

describe('CategoryBadge', () => {
  it('infoBadgeMutedViolationBadgeRed', () => {
    render(<><CategoryBadge category="ROTATION" isViolation={false} /><CategoryBadge category="APP_EXIT" isViolation /></>)
    expect(screen.getByText('Rotasi layar').closest('span')).toHaveClass('bg-slate-100')
    const v = screen.getByText('Keluar aplikasi').closest('span')!
    expect(v).toHaveClass('bg-red-100')
    expect(v).toHaveAttribute('title', 'APP_EXIT')
    expect(v).toHaveTextContent('Pelanggaran')
  })

  it('unknownCategoryShownRaw', () => {
    render(<CategoryBadge category="WEIRD_X" isViolation={false} />)
    expect(screen.getByText('WEIRD_X')).toBeInTheDocument()
  })
})

describe('source', () => {
  it('noDangerouslySetInnerHTMLInSource', () => {
    const files = import.meta.glob('/src/**/*.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
    expect(Object.keys(files)).toContain('/src/App.tsx')
    expect(Object.keys(files).length).toBeGreaterThan(10)
    const bad = Object.entries(files).filter(([p, s]) => !p.endsWith('Review.test.tsx') && s.includes('dangerouslySetInnerHTML'))
    expect(bad).toEqual([])
  })
})
