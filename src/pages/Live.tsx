import { useParams } from 'react-router-dom'
import CategoryBadge, { isViolationCategory } from '../components/CategoryBadge'
import type { LiveFeed } from '../types'
import { usePolling } from '../usePolling'

const CONTACT: Record<string, string> = { TERHUBUNG: 'Terhubung', TERPUTUS: 'Terputus', TIDAK_PERNAH: 'Tidak pernah terhubung' }
const CONTACT_TONE: Record<string, string> = { TERHUBUNG: 'badge-ok', TERPUTUS: 'badge-warn', TIDAK_PERNAH: 'badge-neutral' }

export default function Live() {
  const { id } = useParams()
  const { data, error } = usePolling<LiveFeed>(
    `/api/guru/exams/${encodeURIComponent(id ?? '')}/live`,
    5000,
  )
  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Monitor</h1>
          <p className="page-sub">Data tertunda bila siswa offline</p>
        </div>
        {data && (
          <p className="flex items-center gap-2 text-sm text-muted" aria-live="polite">
            <span aria-hidden="true" className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-ok" />
            </span>
            Diperbarui {data.generatedAtWib}
          </p>
        )}
      </div>
      {error && <p role="alert" className="alert alert-bad mb-4">Gagal memuat, mencoba lagi</p>}
      <div>
        {data && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Nama</th><th>Kelas</th><th className="text-right">Pelanggaran</th><th>Terakhir</th><th>Kontak</th><th>Terlihat</th></tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.nisn} className={r.violationCount > 0 ? 'bg-bad-bg/30' : ''}>
                    <td className="font-medium">{r.name}</td>
                    <td>{r.className}</td>
                    <td className={`num text-right ${r.violationCount > 0 ? 'font-semibold text-bad' : 'text-muted'}`}>{r.violationCount}</td>
                    <td>{r.lastCategory && <CategoryBadge category={r.lastCategory} isViolation={isViolationCategory(r.lastCategory)} />}</td>
                    <td>{r.contact && <span className={`badge ${CONTACT_TONE[r.contact] ?? 'badge-neutral'}`}>{CONTACT[r.contact] ?? r.contact}</span>}</td>
                    <td className="num whitespace-nowrap text-muted">{r.lastSeenWib}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
