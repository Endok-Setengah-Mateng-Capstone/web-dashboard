import { useParams } from 'react-router-dom'
import CategoryBadge from '../components/CategoryBadge'
import { usePolling } from '../usePolling'

interface LiveRow {
  nisn: string
  name: string
  className: string
  violationCount: number
  lastCategory: string | null
  lastSeenWib: string | null
  contact?: 'TERHUBUNG' | 'TERPUTUS' | 'TIDAK_PERNAH' // absent until GB13
}
const INFO = ['INCOMING_CALL', 'ROTATION', 'NETWORK_LOST', 'LOW_BATTERY', 'CLOCK_UNVERIFIED']
const CONTACT = { TERHUBUNG: 'Terhubung', TERPUTUS: 'Terputus', TIDAK_PERNAH: 'Tidak pernah terhubung' }

export default function Live() {
  const { id } = useParams()
  const { data, error } = usePolling<{ generatedAtWib: string; rows: LiveRow[] }>(
    `/api/guru/exams/${encodeURIComponent(id ?? '')}/live`,
    5000,
  )
  return (
    <div>
      <h1 className="text-xl font-semibold">Monitor</h1>
      <p className="text-sm text-slate-600">Data tertunda bila siswa offline</p>
      {error && <p role="alert" className="my-2 text-red-700">Gagal memuat, mencoba lagi</p>}
      <div aria-live="polite">
        {data && (
          <>
            <p className="text-sm">Diperbarui {data.generatedAtWib}</p>
            <table className="mt-2 w-full text-left">
              <thead>
                <tr><th>Nama</th><th>Kelas</th><th>Pelanggaran</th><th>Terakhir</th><th>Kontak</th><th>Terlihat</th></tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.nisn}>
                    <td>{r.name}</td>
                    <td>{r.className}</td>
                    <td>{r.violationCount}</td>
                    <td>{r.lastCategory && <CategoryBadge category={r.lastCategory} isViolation={!INFO.includes(r.lastCategory)} />}</td>
                    <td>{r.contact && <span className="rounded bg-slate-100 px-2 py-0.5 text-sm">{CONTACT[r.contact]}</span>}</td>
                    <td>{r.lastSeenWib}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>
    </div>
  )
}
