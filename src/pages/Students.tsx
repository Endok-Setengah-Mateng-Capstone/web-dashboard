import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, ApiError } from '../api'
import RowErrors from '../components/RowErrors'
import type { ImportResult, RowError, Student } from '../types'

const btn = 'rounded border px-2 py-1 hover:bg-slate-100'

export default function Students() {
  const [rows, setRows] = useState<Student[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [rowErrors, setRowErrors] = useState<RowError[]>([])
  const [resetNisn, setResetNisn] = useState<string>()
  const [password, setPassword] = useState('')

  const load = useCallback(
    () => api.get<Student[]>('/api/guru/admin/students').then(setRows, (e: Error) => setError(e.message)),
    [],
  )
  useEffect(() => { load() }, [load])

  async function run(fn: () => Promise<void>) {
    setError('')
    setNotice('')
    try {
      await fn()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const upload = (file: File, reset: () => void) =>
    run(async () => {
      setRowErrors([])
      const fd = new FormData()
      fd.append('file', file)
      try {
        const r = await api.send<ImportResult>('POST', '/api/guru/admin/students/import', fd)
        setNotice(`${r.imported} siswa diimpor`)
        await load()
      } catch (e) {
        const errs = e instanceof ApiError && (e.body as { errors?: RowError[] } | undefined)?.errors
        if (!errs) throw e
        setRowErrors(errs)
      } finally {
        reset() // allow re-selecting the corrected file
      }
    })

  const toggle = (s: Student) =>
    run(async () => {
      const r = await api.send<{ active: boolean }>('POST', `/api/guru/admin/students/${s.nisn}/toggle`)
      setRows((l) => l.map((x) => (x.nisn === s.nisn ? { ...x, active: r.active } : x)))
    })

  const reset = (e: FormEvent) => {
    e.preventDefault()
    return run(async () => {
      await api.send('POST', `/api/guru/admin/students/${resetNisn}/reset-password`, { password })
      setNotice('Password diganti')
      setResetNisn(undefined)
      setPassword('')
    })
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Siswa</h1>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {notice && <p role="status" className="text-green-700">{notice}</p>}
      <label className="flex flex-col">
        Impor CSV
        <input
          type="file"
          accept=".csv"
          onChange={(e) => {
            const input = e.target
            if (input.files?.[0]) upload(input.files[0], () => { input.value = '' })
          }}
        />
      </label>
      {rowErrors.length > 0 && <RowErrors errors={rowErrors} />}
      {resetNisn && (
        <form onSubmit={reset} className="flex items-end gap-2">
          <label className="flex flex-col">
            Password baru
            <input className="rounded border px-2 py-1" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <button className={btn}>Simpan</button>
          <button type="button" className={btn} onClick={() => setResetNisn(undefined)}>Batal</button>
        </form>
      )}
      <table className="w-full border text-left">
        <thead className="bg-slate-100">
          <tr><th className="p-2">NISN</th><th className="p-2">Nama</th><th className="p-2">Kelas</th><th className="p-2">Status</th><th className="p-2">Aksi</th></tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.nisn} className="border-t">
              <td className="p-2">{s.nisn}</td><td className="p-2">{s.name}</td><td className="p-2">{s.className}</td>
              <td className="p-2">{s.active ? 'Aktif' : 'Nonaktif'}</td>
              <td className="flex gap-2 p-2">
                <button className={btn} onClick={() => setResetNisn(s.nisn)}>Reset password</button>
                <button className={btn} onClick={() => toggle(s)}>{s.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
