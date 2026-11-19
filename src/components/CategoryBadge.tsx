const LABELS: Record<string, string> = {
  APP_EXIT: 'Keluar aplikasi',
  SPLIT_SCREEN: 'Layar terbagi',
  FLOATING_PIP: 'Jendela mengambang',
  NOTIFICATION_PANEL: 'Panel notifikasi',
  COPY_PASTE: 'Salin-tempel',
  INCOMING_CALL: 'Telepon masuk',
  ROTATION: 'Rotasi layar',
  NETWORK_LOST: 'Jaringan putus',
  LOW_BATTERY: 'Baterai lemah',
  CLOCK_UNVERIFIED: 'Jam belum terverifikasi',
}
export const CATEGORIES = Object.keys(LABELS)
const INFO = ['INCOMING_CALL', 'ROTATION', 'NETWORK_LOST', 'LOW_BATTERY', 'CLOCK_UNVERIFIED']
export const isViolationCategory = (c: string) => !INFO.includes(c)
export const categoryLabel = (c: string) => LABELS[c] ?? c

// Colour is never the only cue: violations also carry the word "Pelanggaran"; the raw code is in the title.
export default function CategoryBadge({ category, isViolation }: { category: string; isViolation: boolean }) {
  return (
    <span
      title={category}
      className={`inline-block rounded px-2 py-0.5 text-sm ${isViolation ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-600'}`}
    >
      {isViolation && <span className="font-semibold">Pelanggaran: </span>}
      {categoryLabel(category)}
    </span>
  )
}
