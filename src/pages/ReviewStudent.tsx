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
    <div className="space-y-3">
      <Link className="underline" to={`/exams/${encodeURIComponent(id)}/review`}>Kembali</Link>
      {error && <p role="alert">{error}</p>}
      {data && (
        <>
          <h1 className="text-xl font-semibold">{data.name} ({data.nisn}) - {data.className}</h1>
          <p className="text-sm">Sistem hanya mencatat. Keputusan ada di guru.</p>
          <ul className="flex flex-wrap gap-3">
            {Object.entries(data.counts).map(([c, n]) => (
              <li key={c} title={c}>{categoryLabel(c)}: <strong>{n}</strong></li>
            ))}
          </ul>
          <table className="w-full text-left">
            <thead><tr><th>Waktu</th><th>Kategori</th><th>Soal</th><th>Durasi</th></tr></thead>
            <tbody>
              {data.timeline.map((r) => (
                <tr key={r.id} className="border-t">
                  <td>{r.startedAtWib}</td>
                  <td><CategoryBadge category={r.category} isViolation={r.isViolation} /></td>
                  <td>{r.questionNo}</td>
                  <td>{formatDuration(r.durationMs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}
