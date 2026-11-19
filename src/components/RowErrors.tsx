import type { RowError } from '../types'

export default function RowErrors({ errors }: { errors: RowError[] }) {
  return (
    <table className="w-full border text-left" aria-label="Kesalahan impor">
      <thead className="bg-slate-100">
        <tr><th className="p-2">Baris</th><th className="p-2">Masalah</th></tr>
      </thead>
      <tbody>
        {errors.map((e, i) => (
          <tr key={i} className="border-t"><td className="p-2">{e.line}</td><td className="p-2">{e.message}</td></tr>
        ))}
      </tbody>
    </table>
  )
}
