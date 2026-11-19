import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Exams from './Exams'
import { mockFetch } from '../test/mockFetch'
import type { Exam } from '../types'

const exam = (o: Partial<Exam>): Exam => ({
  id: 'e1', title: 'UTS Matematika', subject: 'Matematika', start: '2026-11-20T07:30', end: '2026-11-20T09:30',
  startAt: 1, endAt: 2, startWib: '20/11/2026 07:30 WIB', endWib: '20/11/2026 09:30 WIB', status: 'DRAFT', version: 0,
  token: null, shuffleQuestions: false, shuffleOptions: false, className: null, questionCount: 0, ...o,
})
const renderList = () => render(<MemoryRouter><Exams /></MemoryRouter>)
afterEach(() => vi.restoreAllMocks())

describe('Exams', () => {
  it('listShowsWibStringsFromServer', async () => {
    mockFetch({ 'GET /api/guru/exams': { status: 200, body: [exam({})] } })
    renderList()
    expect(await screen.findByText('20/11/2026 07:30 WIB')).toBeInTheDocument()
    expect(screen.getByText('20/11/2026 09:30 WIB')).toBeInTheDocument()
    expect(screen.getByText('Draf')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'UTS Matematika' })).toHaveAttribute('href', '/exams/e1')
    expect(screen.getByRole('link', { name: 'Buat ujian' })).toHaveAttribute('href', '/exams/new')
  })

  it('deleteHiddenForPublished', async () => {
    mockFetch({
      'GET /api/guru/exams': {
        status: 200,
        body: [exam({ id: 'a', title: 'Draf A' }), exam({ id: 'b', title: 'Terbit B', status: 'PUBLISHED', version: 1 })],
      },
    })
    renderList()
    await screen.findByText('Terbit B')
    expect(screen.getByText('Terbit')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Hapus/ })).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Hapus Draf A' })).toBeInTheDocument()
  })

  it('deleteConfirmsThenRemovesRow', async () => {
    const f = mockFetch({
      'GET /api/guru/exams': { status: 200, body: [exam({})] },
      'DELETE /api/guru/exams/e1': { status: 204 },
    })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderList()
    await userEvent.click(await screen.findByRole('button', { name: 'Hapus UTS Matematika' }))
    await vi.waitFor(() => expect(screen.queryByText('UTS Matematika')).toBeNull())
    expect(f).toHaveBeenCalledWith('/api/guru/exams/e1', expect.objectContaining({ method: 'DELETE' }))
  })

  it('serverErrorShownInAlert', async () => {
    mockFetch({ 'GET /api/guru/exams': { status: 500, body: { error: 'Galat server' } } })
    renderList()
    expect((await screen.findByRole('alert')).textContent).toBe('Galat server')
  })

  it('networkErrorShownInIndonesian', async () => {
    globalThis.fetch = vi.fn(async () => { throw new TypeError('Failed to fetch') }) as typeof fetch
    renderList()
    expect((await screen.findByRole('alert')).textContent).toBe('Tidak dapat terhubung ke server')
  })
})
