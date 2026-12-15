import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, ApiError } from '../api'
import RowErrors from '../components/RowErrors'
import type { ImportResult, RowError, Student } from '../types'

export default function Students() {
  const [rows, setRows] = useState<Student[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [rowErrors, setRowErrors] = useState<RowError[]>([])
  const [target, setTarget] = useState<Student>()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const empty = { nisn: '', name: '', className: '', password: '' }
  const [form, setForm] = useState(empty)
  const field = (k: keyof typeof form) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value }),
  })

  const load = useCallback(
    () => api.get<Student[]>('/api/guru/admin/students').then(setRows, (e: Error) => setError(e.message)),
    [],
  )
  useEffect(() => { load() }, [load])

  async function run(fn: () => Promise<void>) {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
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

  const add = (e: FormEvent) => {
    e.preventDefault()
    return run(async () => {
      await api.send<Student>('POST', '/api/guru/admin/students', form)
      setNotice('Siswa ditambahkan')
      setForm(empty)
      await load()
    })
  }

  const toggle = (s: Student) =>
    run(async () => {
      const r = await api.send<{ active: boolean }>('POST', `/api/guru/admin/students/${encodeURIComponent(s.nisn)}/toggle`)
      setRows((l) => l.map((x) => (x.nisn === s.nisn ? { ...x, active: r.active } : x)))
    })

  const reset = (e: FormEvent) => {
    e.preventDefault()
    return run(async () => {
      await api.send('POST', `/api/guru/admin/students/${encodeURIComponent(target!.nisn)}/reset-password`, { password })
      setNotice('Password diganti')
      setTarget(undefined)
      setPassword('')
    })
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Siswa</h1>
          <p className="page-sub">{rows.length} siswa</p>
        </div>
      </div>
      <div className="space-y-4">
        {error && <p role="alert" className="alert alert-bad">{error}</p>}
        {notice && <p role="status" className="alert alert-ok">{notice}</p>}
        <form onSubmit={add} className="card grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] lg:items-end">
          <label className="label">NISN<input className="field" required inputMode="numeric" pattern="[0-9]+" title="NISN harus berupa angka" autoComplete="off" {...field('nisn')} /></label>
          <label className="label">Nama<input className="field" required autoComplete="off" {...field('name')} /></label>
          <label className="label">Kelas<input className="field" required autoComplete="off" {...field('className')} /></label>
          <label className="label">Password<input className="field" type="password" required autoComplete="new-password" {...field('password')} /></label>
          <button disabled={busy} className="btn btn-primary md:min-h-10">Tambah siswa</button>
        </form>
        <div className="card p-4">
          <label className="label max-w-md">
            Impor CSV
            <input
              className="field"
              type="file"
              disabled={busy}
              accept=".csv"
              onChange={(e) => {
                const input = e.target
                if (input.files?.[0]) upload(input.files[0], () => { input.value = '' })
              }}
            />
          </label>
        </div>
        {rowErrors.length > 0 && <RowErrors errors={rowErrors} />}
        {target && (
          <form onSubmit={reset} className="card flex flex-wrap items-end gap-3 border-brand/40 p-4">
            <label className="label min-w-64 flex-1">
              Password baru untuk {target.name} ({target.nisn})
              <input className="field" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            <button className="btn btn-primary md:min-h-10" disabled={busy}>Simpan</button>
            <button type="button" className="btn md:min-h-10" onClick={() => setTarget(undefined)}>Batal</button>
          </form>
        )}
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>NISN</th><th>Nama</th><th>Kelas</th><th>Status</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.nisn}>
                  <td className="num">{s.nisn}</td><td className="font-medium">{s.name}</td><td>{s.className}</td>
                  <td><span className={`badge ${s.active ? 'badge-ok' : 'badge-neutral'}`}>{s.active ? 'Aktif' : 'Nonaktif'}</span></td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-sm" disabled={busy} onClick={() => setTarget(s)}>Reset password</button>
                      <button className={`btn btn-sm ${s.active ? 'btn-danger' : ''}`} disabled={busy} onClick={() => toggle(s)}>{s.active ? 'Nonaktifkan' : 'Aktifkan'}</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
