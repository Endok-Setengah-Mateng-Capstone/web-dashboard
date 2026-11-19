import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { api, errorMessage } from '../api'
import { usePolling } from '../usePolling'

interface ReadyRow {
  nisn: string
  name: string
  className: string
  status: 'SIAP' | 'VERSI_LAMA' | 'BELUM'
  version: number | null
  alertDeviceShort: string | null
}
const STATUS = { SIAP: 'SIAP', VERSI_LAMA: 'VERSI LAMA', BELUM: 'BELUM' }

export default function Readiness() {
  const { id } = useParams()
  const base = `/api/guru/exams/${encodeURIComponent(id ?? '')}`
  const { data, error, reload } = usePolling<{ ready: number; total: number; rows: ReadyRow[] }>(`${base}/readiness`, 10000)
  const [pending, setPending] = useState<string>()
  const [resetError, setResetError] = useState('')

  async function reset(r: ReadyRow) {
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
      <h1 className="text-xl font-semibold">Kesiapan</h1>
      {error && <p role="alert" className="my-2 text-red-700">Gagal memuat, mencoba lagi</p>}
      {resetError && <p role="alert" className="my-2 text-red-700">{resetError}</p>}
      {data && (
        <>
          <p className="my-2">{`${data.ready}/${data.total} siap`}</p>
          <table className="w-full text-left">
            <thead><tr><th>Nama</th><th>Kelas</th><th>Status</th><th>Perangkat</th></tr></thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.nisn}>
                  <td>{r.name}</td>
                  <td>{r.className}</td>
                  <td><span className="rounded bg-slate-100 px-2 py-0.5 text-sm">{STATUS[r.status]}</span></td>
                  <td>
                    {r.alertDeviceShort && (
                      <>
                        <p role="alert" className="text-red-700">Dipakai di perangkat lain ({r.alertDeviceShort})</p>
                        <button
                          className="rounded border px-2 py-1 disabled:opacity-50"
                          disabled={pending === r.nisn}
                          aria-label={`Izinkan perangkat baru untuk ${r.name}`}
                          onClick={() => reset(r)}
                        >
                          Izinkan perangkat baru
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  )
}
