import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, api } from '../api'
import type { Exam } from '../types'

const msg = (e: unknown) => (e instanceof ApiError ? e.message : 'Tidak dapat terhubung ke server')

export default function Exams() {
  const [exams, setExams] = useState<Exam[]>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  useEffect(() => {
    api.get<Exam[]>('/api/guru/exams').then(setExams, (e) => setError(msg(e)))
  }, [])

  async function remove(x: Exam) {
    if (!confirm(`Hapus ujian "${x.title}"?`)) return
    setBusy(x.id)
    setError('')
    try {
      await api.send('DELETE', `/api/guru/exams/${encodeURIComponent(x.id)}`)
      setExams((l) => l?.filter((e) => e.id !== x.id))
    } catch (e) {
      setError(msg(e))
    }
    setBusy('')
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Daftar Ujian</h1>
        <Link to="/exams/new" className="rounded bg-blue-700 px-3 py-2 text-white">Buat ujian</Link>
      </div>
      {error && <p role="alert" className="mt-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
      {!exams && !error && <p className="mt-3">Memuat...</p>}
      {exams && (
        <table className="mt-4 w-full text-left text-sm">
          <thead>
            <tr>
              {['Judul', 'Mapel', 'Mulai', 'Selesai', 'Status', 'Versi', 'Aksi'].map((h) => <th key={h} className="p-2">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {exams.map((x) => (
              <tr key={x.id} className="border-t">
                <td className="p-2"><Link className="text-blue-700 underline" to={`/exams/${encodeURIComponent(x.id)}`}>{x.title}</Link></td>
                <td className="p-2">{x.subject}</td>
                <td className="p-2">{x.startWib}</td>
                <td className="p-2">{x.endWib}</td>
                <td className="p-2">
                  <span className={`rounded px-2 py-0.5 text-xs ${x.status === 'PUBLISHED' ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-700'}`}>
                    {x.status === 'PUBLISHED' ? 'Terbit' : 'Draf'}
                  </span>
                </td>
                <td className="p-2">{x.version}</td>
                <td className="space-x-2 p-2">
                  <Link className="text-blue-700 underline" to={`/exams/${encodeURIComponent(x.id)}/edit`} aria-label={`Ubah ${x.title}`}>Ubah</Link>
                  {x.status === 'DRAFT' && (
                    <button disabled={busy === x.id} onClick={() => remove(x)} aria-label={`Hapus ${x.title}`} className="text-red-700 underline disabled:opacity-50">Hapus</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
