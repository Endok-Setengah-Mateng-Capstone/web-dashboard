import type { RowError } from '../types'

/** `unit` names what `line` counts: a CSV line or, for Word imports, a question number. */
export default function RowErrors({ errors, unit = 'Baris' }: { errors: RowError[]; unit?: 'Baris' | 'Soal' }) {
  return (
    <div className="table-wrap border-bad/25">
      <table className="table" aria-label="Kesalahan impor">
        <thead>
          <tr><th className="w-24">{unit}</th><th>Masalah</th></tr>
        </thead>
        <tbody>
          {errors.map((e, i) => (
            <tr key={i}><td className="num text-bad">{e.line}</td><td>{e.message}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
