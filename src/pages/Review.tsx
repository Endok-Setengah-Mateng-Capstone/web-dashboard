import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, errorMessage } from '../api'
import CategoryBadge, { CATEGORIES, categoryLabel } from '../components/CategoryBadge'
import type { ReviewRow } from '../types'

export const formatDuration = (ms: number) => {
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function Review() {
  const { id = '' } = useParams()
  const [nisn, setNisn] = useState('')
  const [category, setCategory] = useState('')
  const [only, setOnly] = useState(false)
  const [rows, setRows] = useState<ReviewRow[]>()
  const [error, setError] = useState('')
  const base = `/api/guru/exams/${encodeURIComponent(id)}`

  useEffect(() => {
    const q = new URLSearchParams()
    if (nisn) q.set('nisn', nisn)
    if (category) q.set('category', category)
    if (only) q.set('onlyViolations', '1')
    const qs = q.toString()
    let stale = false
    api.get<ReviewRow[]>(`${base}/review${qs ? `?${qs}` : ''}`).then(
      (r) => { if (!stale) { setRows(r); setError('') } },
      (e) => { if (!stale) { setRows(undefined); setError(errorMessage(e)) } },
    )
    return () => { stale = true } // ignore out-of-order answers while typing
  }, [base, nisn, category, only])

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Pelanggaran</h1>
          <p className="page-sub">Sistem hanya mencatat. Keputusan ada di guru.</p>
        </div>
        <a className="btn" href={`${base}/review.csv`}>Unduh CSV</a>
      </div>
      <div className="card mb-5 flex flex-wrap items-end gap-4 p-4">
        <label className="label">NISN
          <input className="field num w-44" inputMode="numeric" value={nisn} onChange={(e) => setNisn(e.target.value)} />
        </label>
        <label className="label">Kategori
          <select className="field w-56" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Semua</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-2.5 text-sm md:min-h-10"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> Hanya pelanggaran</label>
      </div>
      {error && <p role="alert" className="alert alert-bad">{error}</p>}
      {rows && rows.length === 0 && <p className="empty">Belum ada catatan.</p>}
      {rows && rows.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Waktu</th><th>Siswa</th><th>Kelas</th><th>Kategori</th><th className="text-right">Soal</th><th className="text-right">Durasi</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="num whitespace-nowrap text-muted">{r.startedAtWib}</td>
                  <td><Link className="link" to={`/exams/${encodeURIComponent(id)}/review/${encodeURIComponent(r.nisn)}`}>{r.name}</Link></td>
                  <td>{r.className}</td>
                  <td><CategoryBadge category={r.category} isViolation={r.isViolation} /></td>
                  <td className="num text-right">{r.questionNo}</td>
                  <td className="num text-right">{formatDuration(r.durationMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
