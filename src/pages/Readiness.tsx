import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { api, errorMessage } from '../api'
import type { Readiness as ReadinessFeed, ReadinessRow } from '../types'
import { usePolling } from '../usePolling'

const STATUS: Record<string, string> = { SIAP: 'SIAP', VERSI_LAMA: 'VERSI LAMA', BELUM: 'BELUM' }
const STATUS_TONE: Record<string, string> = { SIAP: 'badge-ok', VERSI_LAMA: 'badge-warn', BELUM: 'badge-neutral' }

export default function Readiness() {
  const { id } = useParams()
  const base = `/api/guru/exams/${encodeURIComponent(id ?? '')}`
  const { data, error, reload } = usePolling<ReadinessFeed>(`${base}/readiness`, 10000)
  const [pending, setPending] = useState<string>()
  const [resetError, setResetError] = useState('')

  async function reset(r: ReadinessRow) {
    if (!window.confirm(`Izinkan perangkat baru untuk ${r.name}? Perangkat lama akan terlepas.`)) return
    setPending(r.nisn)
    setResetError('')
    try {
      await api.send('POST', `${base}/students/${encodeURIComponent(r.nisn)}/reset-device`)
      reload()
    } catch (e) {
      setResetError(errorMessage(e))
    } finally {
      setPending(undefined)
    }
  }

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">Kesiapan</h1>
      </div>
      {error && <p role="alert" className="alert alert-bad mb-4">Gagal memuat, mencoba lagi</p>}
      {resetError && <p role="alert" className="alert alert-bad mb-4">{resetError}</p>}
      {data && (
        <>
          <div className="stat mb-5 max-w-md">
            <p className="stat-value text-xl" aria-live="polite">{`${data.ready}/${data.total} siap`}</p>
            <div aria-hidden="true" className="mt-3 h-2 overflow-hidden rounded-full bg-chip">
              <div className="h-full rounded-full bg-ok transition-[width] duration-300" style={{ width: `${data.total ? (data.ready / data.total) * 100 : 0}%` }} />
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Nama</th><th>Kelas</th><th>Status</th><th>Perangkat</th></tr></thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.nisn}>
                    <td className="font-medium">{r.name}</td>
                    <td>{r.className}</td>
                    <td><span className={`badge ${STATUS_TONE[r.status] ?? 'badge-neutral'}`}>{STATUS[r.status] ?? r.status}</span></td>
                    <td>
                      {r.alertDeviceShort && (
                        <div className="flex flex-wrap items-center gap-3">
                          <p role="alert" className="text-sm text-bad">Dipakai di perangkat lain (<span className="num">{r.alertDeviceShort}</span>)</p>
                          <button
                            className="btn btn-sm"
                            disabled={pending === r.nisn}
                            aria-label={`Izinkan perangkat baru untuk ${r.name}`}
                            onClick={() => reset(r)}
                          >
                            Izinkan perangkat baru
                          </button>
                        </div>
                      )}
                    </td>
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
