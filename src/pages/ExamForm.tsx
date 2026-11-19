import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ApiError, api } from '../api'
import type { Exam, ExamInput } from '../types'

const field = 'mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600'
const empty: ExamInput = { title: '', subject: '', start: '', end: '', shuffleQuestions: false, shuffleOptions: false, className: '' }
const msg = (e: unknown) => (e instanceof ApiError ? e.message : 'Tidak dapat terhubung ke server')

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
      (e) => setError(msg(e)),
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
      setError(msg(err))
      setPending(false)
    }
  }

  return (
    <form onSubmit={submit} className="max-w-lg space-y-4">
      <h1 className="text-xl font-semibold">{id ? 'Ubah Ujian' : 'Buat Ujian'}</h1>
      {error && <p role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      {loading ? (
        !error && <p>Memuat...</p>
      ) : (
        <>
          <label className="block text-sm font-medium">Judul
            <input className={field} value={f.title} onChange={(e) => set('title', e.target.value)} required />
          </label>
          <label className="block text-sm font-medium">Mapel
            <input className={field} value={f.subject} onChange={(e) => set('subject', e.target.value)} required />
          </label>
          <label className="block text-sm font-medium">Mulai (WIB)
            <input className={field} type="datetime-local" value={f.start} onChange={(e) => set('start', e.target.value)} required />
          </label>
          <label className="block text-sm font-medium">Selesai (WIB)
            <input className={field} type="datetime-local" value={f.end} onChange={(e) => set('end', e.target.value)} required />
          </label>
          <label className="block text-sm font-medium">Kelas (kosongkan untuk semua kelas)
            <input className={field} value={f.className} onChange={(e) => set('className', e.target.value)} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.shuffleQuestions} onChange={(e) => set('shuffleQuestions', e.target.checked)} /> Acak urutan soal
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.shuffleOptions} onChange={(e) => set('shuffleOptions', e.target.checked)} /> Acak urutan opsi
          </label>
          <button type="submit" disabled={pending} className="rounded bg-blue-700 px-4 py-2 font-medium text-white disabled:opacity-50">Simpan</button>
        </>
      )}
    </form>
  )
}
