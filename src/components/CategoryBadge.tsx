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
// Same whitelist as backend `is_violation`: unknown categories are treated as info.
const VIOLATIONS = ['APP_EXIT', 'SPLIT_SCREEN', 'FLOATING_PIP', 'NOTIFICATION_PANEL', 'COPY_PASTE']
export const isViolationCategory = (c: string) => VIOLATIONS.includes(c)
export const categoryLabel = (c: string) => LABELS[c] ?? c

// Colour is never the only cue: violations also carry the word "Pelanggaran"; the raw code is in the title.
export default function CategoryBadge({ category, isViolation }: { category: string; isViolation: boolean }) {
  return (
    <span
      title={category}
      className={`badge ${isViolation ? 'badge-bad' : 'badge-neutral'}`}
    >
      {/* the separate space keeps "Pelanggaran: X" as text; flex drops it visually and the gap spaces it */}
      {isViolation && <><span className="font-semibold">Pelanggaran:</span>{' '}</>}
      {categoryLabel(category)}
    </span>
  )
}
