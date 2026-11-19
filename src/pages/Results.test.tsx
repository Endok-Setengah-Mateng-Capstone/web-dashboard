import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { mockFetch } from '../test/mockFetch'
import Results from './Results'

const row = (o: object = {}) => ({
  nisn: '123', name: 'Ani', className: 'XII IPA 1', correct: 8, total: 10, scorePoints: 17.5, maxPoints: 20,
  nilai: 87.5, submittedAtWib: '20/11/2026 09:10 WIB', status: 'SUDAH_KUMPUL', violationCount: 2,
  noContactDuringExam: false, clockUnverifiedCount: 0, ...o,
})
const renderResults = () =>
  render(
    <MemoryRouter initialEntries={['/exams/e1/results']}>
      <Routes><Route path="exams/:id/results" element={<Results />} /></Routes>
    </MemoryRouter>,
  )

describe('Results', () => {
  it('belumKumpulShown', async () => {
    mockFetch({ 'GET /api/guru/exams/e1/results': { status: 200, body: [row({ status: 'BELUM_KUMPUL', submittedAtWib: null })] } })
    renderResults()
    expect(await screen.findByText('Belum kumpul')).toBeInTheDocument()
  })

  it('noContactBadgeShown', async () => {
    mockFetch({ 'GET /api/guru/exams/e1/results': { status: 200, body: [row({ noContactDuringExam: true })] } })
    renderResults()
    expect(await screen.findByText('Tidak ada kontak saat ujian; log baru masuk setelah ujian')).toBeInTheDocument()
  })

  it('nilaiShownWithTwoDecimals', async () => {
    mockFetch({ 'GET /api/guru/exams/e1/results': { status: 200, body: [row()] } })
    renderResults()
    expect(await screen.findByText('87,50')).toBeInTheDocument()
    expect(screen.getByText('17,5 / 20')).toBeInTheDocument()
    expect(screen.getByText('8 / 10')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Unduh CSV' })).toHaveAttribute('href', '/api/guru/exams/e1/results.csv')
  })

  it('clockCountDashWhenAbsent', async () => {
    const { clockUnverifiedCount: _omit, ...legacy } = row() as Record<string, unknown>
    mockFetch({ 'GET /api/guru/exams/e1/results': { status: 200, body: [legacy] } })
    renderResults()
    expect(await screen.findByText('-')).toBeInTheDocument()
  })

  it('showsServerError', async () => {
    mockFetch({ 'GET /api/guru/exams/e1/results': { status: 403, body: { error: 'Tidak boleh' } } })
    renderResults()
    expect(await screen.findByRole('alert')).toHaveTextContent('Tidak boleh')
  })
})
