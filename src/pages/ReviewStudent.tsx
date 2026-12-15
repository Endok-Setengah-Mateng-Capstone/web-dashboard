import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, errorMessage } from '../api'
import CategoryBadge, { categoryLabel } from '../components/CategoryBadge'
import type { ReviewStudent as Data } from '../types'
import { formatDuration } from './Review'

export default function ReviewStudent() {
  const { id = '', nisn = '' } = useParams()
  const [data, setData] = useState<Data>()
  const [error, setError] = useState('')
  useEffect(() => {
    api.get<Data>(`/api/guru/exams/${encodeURIComponent(id)}/review/${encodeURIComponent(nisn)}`).then(setData, (e) => setError(errorMessage(e)))
  }, [id, nisn])

  return (
    <div className="space-y-5">
      <Link className="link inline-flex items-center gap-1 text-sm" to={`/exams/${encodeURIComponent(id)}/review`}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
        Kembali
      </Link>
      {error && <p role="alert" className="alert alert-bad">{error}</p>}
      {data && (
        <>
          <div>
            <h1 className="page-title">{data.name} ({data.nisn}) - {data.className}</h1>
            <p className="page-sub">Sistem hanya mencatat. Keputusan ada di guru.</p>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Object.entries(data.counts).map(([c, n]) => (
              <li key={c} title={c} className="stat text-sm text-muted">{categoryLabel(c)}: <strong className="stat-value block text-xl">{n}</strong></li>
            ))}
          </ul>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Waktu</th><th>Kategori</th><th className="text-right">Soal</th><th className="text-right">Durasi</th></tr></thead>
              <tbody>
                {data.timeline.map((r) => (
                  <tr key={r.id}>
                    <td className="num whitespace-nowrap text-muted">{r.startedAtWib}</td>
                    <td><CategoryBadge category={r.category} isViolation={r.isViolation} /></td>
                    <td className="num text-right">{r.questionNo}</td>
                    <td className="num text-right">{formatDuration(r.durationMs)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
