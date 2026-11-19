import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import ExamForm from './ExamForm'
import { mockFetch } from '../test/mockFetch'

const renderForm = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<h1>Daftar Ujian</h1>} />
        <Route path="/exams/new" element={<ExamForm />} />
        <Route path="/exams/:id/edit" element={<ExamForm />} />
      </Routes>
    </MemoryRouter>,
  )

async function fill() {
  await userEvent.type(screen.getByLabelText('Judul'), 'UTS')
  await userEvent.type(screen.getByLabelText('Mapel'), 'Matematika')
  await userEvent.type(screen.getByLabelText('Mulai (WIB)'), '2026-11-20T07:30')
  await userEvent.type(screen.getByLabelText('Selesai (WIB)'), '2026-11-20T07:00')
}

describe('ExamForm', () => {
  it('checkboxesDefaultOff', () => {
    renderForm('/exams/new')
    expect(screen.getByLabelText('Acak urutan soal')).not.toBeChecked()
    expect(screen.getByLabelText('Acak urutan opsi')).not.toBeChecked()
  })

  it('formSendsDatetimeLocalValueUnchanged', async () => {
    const f = mockFetch({ 'POST /api/guru/exams': { status: 201, body: { id: 'n' } } })
    renderForm('/exams/new')
    await fill()
    await userEvent.type(screen.getByLabelText('Kelas (kosongkan untuk semua kelas)'), 'XII IPA 1')
    await userEvent.click(screen.getByLabelText('Acak urutan soal'))
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }))
    await screen.findByRole('heading', { name: 'Daftar Ujian' })
    const body = JSON.parse(f.mock.calls[0][1]!.body as string)
    expect(body).toEqual({
      title: 'UTS', subject: 'Matematika', start: '2026-11-20T07:30', end: '2026-11-20T07:00',
      shuffleQuestions: true, shuffleOptions: false, className: 'XII IPA 1',
    })
  })

  it('endBeforeStartServerErrorShown', async () => {
    mockFetch({ 'POST /api/guru/exams': { status: 422, body: { error: 'Waktu selesai harus setelah waktu mulai' } } })
    renderForm('/exams/new')
    await fill()
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }))
    expect((await screen.findByRole('alert')).textContent).toBe('Waktu selesai harus setelah waktu mulai')
    expect(screen.getByRole('button', { name: 'Simpan' })).toBeEnabled()
  })

  it('editPrefillsAndPuts', async () => {
    const f = mockFetch({
      'GET /api/guru/exams/e%2F1': {
        status: 200,
        body: { id: 'e/1', title: 'Lama', subject: 'IPA', start: '2026-11-20T07:30', end: '2026-11-20T09:30', shuffleQuestions: true, shuffleOptions: false, className: null },
      },
      'PUT /api/guru/exams/e%2F1': { status: 200, body: { id: 'e/1' } },
    })
    renderForm('/exams/e%2F1/edit')
    expect(await screen.findByDisplayValue('Lama')).toBeInTheDocument()
    expect(screen.getByLabelText('Acak urutan soal')).toBeChecked()
    await userEvent.click(screen.getByRole('button', { name: 'Simpan' }))
    await screen.findByRole('heading', { name: 'Daftar Ujian' })
    expect(JSON.parse(f.mock.calls[1][1]!.body as string).className).toBe('')
  })
})
