import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, errorMessage } from '../api'
import type { Exam } from '../types'

export default function Exams() {
  const [exams, setExams] = useState<Exam[]>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  useEffect(() => {
    api.get<Exam[]>('/api/guru/exams').then(setExams, (e) => setError(errorMessage(e)))
  }, [])

  async function remove(x: Exam) {
    if (!confirm(`Hapus ujian "${x.title}"?`)) return
    setBusy(x.id)
    setError('')
    try {
      await api.send('DELETE', `/api/guru/exams/${encodeURIComponent(x.id)}`)
      setExams((l) => l?.filter((e) => e.id !== x.id))
    } catch (e) {
      setError(errorMessage(e))
    }
    setBusy('')
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Daftar Ujian</h1>
          {exams && <p className="page-sub">{exams.length} ujian</p>}
        </div>
        <Link to="/exams/new" className="btn btn-primary">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
          Buat ujian
        </Link>
      </div>
      {error && <p role="alert" className="alert alert-bad mb-4">{error}</p>}
      {!exams && !error && <p className="loading">Memuat...</p>}
      {exams && exams.length === 0 && <p className="empty">Belum ada ujian. Buat ujian pertama untuk mulai menyusun soal.</p>}
      {exams && exams.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                {['Judul', 'Mapel', 'Mulai', 'Selesai', 'Status', 'Versi', 'Aksi'].map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {exams.map((x) => (
                <tr key={x.id}>
                  <td><Link className="link" to={`/exams/${encodeURIComponent(x.id)}`}>{x.title}</Link></td>
                  <td>{x.subject}</td>
                  <td className="num whitespace-nowrap">{x.startWib}</td>
                  <td className="num whitespace-nowrap">{x.endWib}</td>
                  <td>
                    <span className={`badge ${x.status === 'PUBLISHED' ? 'badge-ok' : 'badge-neutral'}`}>
                      {x.status === 'PUBLISHED' ? 'Terbit' : 'Draf'}
                    </span>
                  </td>
                  <td className="num">{x.version}</td>
                  <td>
                    <div className="flex gap-2">
                      <Link className="btn btn-sm" to={`/exams/${encodeURIComponent(x.id)}/edit`} aria-label={`Ubah ${x.title}`}>Ubah</Link>
                      {x.status === 'DRAFT' && (
                        <button disabled={busy === x.id} onClick={() => remove(x)} aria-label={`Hapus ${x.title}`} className="btn btn-sm btn-danger">Hapus</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
