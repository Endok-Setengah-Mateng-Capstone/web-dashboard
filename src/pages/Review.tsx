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
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Pelanggaran</h1>
      <p className="text-sm">Sistem hanya mencatat. Keputusan ada di guru.</p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block">NISN
          <input className="ml-2 rounded border px-2 py-1" value={nisn} onChange={(e) => setNisn(e.target.value)} />
        </label>
        <label className="block">Kategori
          <select className="ml-2 rounded border px-2 py-1" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">Semua</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
          </select>
        </label>
        <label><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} /> Hanya pelanggaran</label>
        <a className="underline" href={`${base}/review.csv`}>Unduh CSV</a>
      </div>
      {error && <p role="alert">{error}</p>}
      {rows && rows.length === 0 && <p>Belum ada catatan.</p>}
      {rows && rows.length > 0 && (
        <table className="w-full text-left">
          <thead><tr><th>Waktu</th><th>Siswa</th><th>Kelas</th><th>Kategori</th><th>Soal</th><th>Durasi</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t">
                <td>{r.startedAtWib}</td>
                <td><Link className="underline" to={`/exams/${encodeURIComponent(id)}/review/${encodeURIComponent(r.nisn)}`}>{r.name}</Link></td>
                <td>{r.className}</td>
                <td><CategoryBadge category={r.category} isViolation={r.isViolation} /></td>
                <td>{r.questionNo}</td>
                <td>{formatDuration(r.durationMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
