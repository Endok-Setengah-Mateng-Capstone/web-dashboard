import type { RowError } from '../types'

export default function RowErrors({ errors }: { errors: RowError[] }) {
  return (
    <div className="table-wrap border-bad/25">
      <table className="table" aria-label="Kesalahan impor">
        <thead>
          <tr><th className="w-24">Baris</th><th>Masalah</th></tr>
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
