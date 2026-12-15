import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, errorMessage } from '../api'
import type { Exam, ExamInput } from '../types'

const empty: ExamInput = { title: '', subject: '', start: '', end: '', shuffleQuestions: false, shuffleOptions: false, className: '' }

export default function ExamForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [f, setF] = useState<ExamInput>(empty)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [loading, setLoading] = useState(!!id)
  const url = id ? `/api/guru/exams/${encodeURIComponent(id)}` : '/api/guru/exams'
  const set = <K extends keyof ExamInput>(k: K, v: ExamInput[K]) => setF((p) => ({ ...p, [k]: v }))

  useEffect(() => {
    if (!id) return
    api.get<Exam>(url).then(
      (x) => {
        setF({ ...x, className: x.className ?? '' })
        setLoading(false)
      },
      (e) => setError(errorMessage(e)),
    )
  }, [id, url])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setPending(true)
    setError('')
    const { title, subject, start, end, shuffleQuestions, shuffleOptions, className } = f
    try {
      await api.send(id ? 'PUT' : 'POST', url, { title, subject, start, end, shuffleQuestions, shuffleOptions, className })
      navigate('/')
    } catch (err) {
      setError(errorMessage(err))
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="max-w-3xl">
      <div className="page-head">
        <h1 className="page-title">{id ? 'Ubah Ujian' : 'Buat Ujian'}</h1>
      </div>
      {error && <p role="alert" className="alert alert-bad mb-4">{error}</p>}
      {loading ? (
        !error && <p className="loading">Memuat...</p>
      ) : (
        <div className="card-pad space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            <label className="label md:col-span-2">Judul
              <input className="field" value={f.title} onChange={(e) => set('title', e.target.value)} required />
            </label>
            <label className="label">Mapel
              <input className="field" value={f.subject} onChange={(e) => set('subject', e.target.value)} required />
            </label>
            <label className="label">Kelas (kosongkan untuk semua kelas)
              <input className="field" value={f.className} onChange={(e) => set('className', e.target.value)} />
            </label>
            <label className="label">Mulai (WIB)
              <input className="field" type="datetime-local" value={f.start} onChange={(e) => set('start', e.target.value)} required />
            </label>
            <label className="label">Selesai (WIB)
              <input className="field" type="datetime-local" value={f.end} onChange={(e) => set('end', e.target.value)} required />
            </label>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5">
            <label className="flex min-h-11 items-center gap-2.5 text-sm md:min-h-0">
              <input type="checkbox" checked={f.shuffleQuestions} onChange={(e) => set('shuffleQuestions', e.target.checked)} /> Acak urutan soal
            </label>
            <label className="flex min-h-11 items-center gap-2.5 text-sm md:min-h-0">
              <input type="checkbox" checked={f.shuffleOptions} onChange={(e) => set('shuffleOptions', e.target.checked)} /> Acak urutan opsi
            </label>
          </div>
          <div className="flex justify-end border-t border-line pt-5">
            <button type="submit" disabled={pending} className="btn btn-primary px-6">Simpan</button>
          </div>
        </div>
      )}
    </form>
  )
}
