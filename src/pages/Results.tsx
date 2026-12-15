import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api, errorMessage } from '../api'
import type { ResultRow } from '../types'

const nilaiFmt = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const pointsFmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })

export default function Results() {
  const { id = '' } = useParams()
  const [rows, setRows] = useState<ResultRow[]>()
  const [error, setError] = useState('')
  const base = `/api/guru/exams/${encodeURIComponent(id)}`

  useEffect(() => {
    let stale = false
    api.get<ResultRow[]>(`${base}/results`).then(
      (r) => { if (!stale) { setRows(r); setError('') } },
      (e) => { if (!stale) { setRows(undefined); setError(errorMessage(e)) } },
    )
    return () => { stale = true }
  }, [base])

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">Hasil</h1>
        <a className="btn" href={`${base}/results.csv`}>Unduh CSV</a>
      </div>
      {error && <p role="alert" className="alert alert-bad">{error}</p>}
      {rows && rows.length === 0 && <p className="empty">Belum ada siswa.</p>}
      {rows && rows.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nama</th><th>Kelas</th><th className="text-right">Benar/Total</th><th className="text-right">Poin</th><th className="text-right">Nilai</th>
                <th>Dikumpulkan</th><th className="text-right">Pelanggaran</th><th className="text-right">Jam belum terverifikasi</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.nisn}>
                  <td>
                    <span className="font-medium">{r.name}</span>
                    {r.noContactDuringExam && (
                      <span className="badge badge-warn mt-1 flex w-fit whitespace-normal">Tidak ada kontak saat ujian; log baru masuk setelah ujian</span>
                    )}
                  </td>
                  <td>{r.className}</td>
                  <td className="num text-right whitespace-nowrap">{r.correct} / {r.total}</td>
                  <td className="num text-right whitespace-nowrap">{pointsFmt.format(r.scorePoints)} / {pointsFmt.format(r.maxPoints)}</td>
                  <td className="num text-right text-base font-semibold">{nilaiFmt.format(r.nilai)}</td>
                  <td className={`num whitespace-nowrap ${r.submittedAtWib ? '' : 'text-muted'}`}>{r.submittedAtWib ?? 'Belum kumpul'}</td>
                  <td className={`num text-right ${r.violationCount > 0 ? 'font-semibold text-bad' : 'text-muted'}`}>{r.violationCount}</td>
                  <td className="num text-right text-muted">{r.clockUnverifiedCount ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
