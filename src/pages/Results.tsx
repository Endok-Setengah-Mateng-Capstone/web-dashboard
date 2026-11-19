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
    <div className="space-y-3">
      <h1 className="text-xl font-semibold">Hasil</h1>
      <a className="underline" href={`${base}/results.csv`}>Unduh CSV</a>
      {error && <p role="alert">{error}</p>}
      {rows && rows.length === 0 && <p>Belum ada siswa.</p>}
      {rows && rows.length > 0 && (
        <table className="w-full text-left">
          <thead>
            <tr>
              <th>Nama</th><th>Kelas</th><th>Benar/Total</th><th>Poin</th><th>Nilai</th>
              <th>Dikumpulkan</th><th>Pelanggaran</th><th>Jam belum terverifikasi</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.nisn} className="border-t">
                <td>
                  {r.name}
                  {r.noContactDuringExam && (
                    <span className="ml-2 rounded border px-1 text-sm">Tidak ada kontak saat ujian; log baru masuk setelah ujian</span>
                  )}
                </td>
                <td>{r.className}</td>
                <td>{r.correct} / {r.total}</td>
                <td>{pointsFmt.format(r.scorePoints)} / {pointsFmt.format(r.maxPoints)}</td>
                <td>{nilaiFmt.format(r.nilai)}</td>
                <td>{r.submittedAtWib ?? 'Belum kumpul'}</td>
                <td>{r.violationCount}</td>
                <td>{r.clockUnverifiedCount ?? '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
