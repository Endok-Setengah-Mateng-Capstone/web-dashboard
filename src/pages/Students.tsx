import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, ApiError } from '../api'
import PasswordField from '../components/PasswordField'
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
  const [klass, setKlass] = useState('')
  const [query, setQuery] = useState('')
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

  const classes = [...new Set(rows.map((s) => s.className))].sort((a, b) => a.localeCompare(b, 'id', { numeric: true }))
  const q = query.trim().toLowerCase()
  const shown = rows.filter((s) => (!klass || s.className === klass) && (!q || s.name.toLowerCase().includes(q) || s.nisn.includes(q)))

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Siswa</h1>
          <p className="page-sub">{shown.length === rows.length ? `${rows.length} siswa` : `${shown.length} dari ${rows.length} siswa`}</p>
        </div>
      </div>
      <div className="space-y-4">
        {error && <p role="alert" className="alert alert-bad">{error}</p>}
        {notice && <p role="status" className="alert alert-ok">{notice}</p>}
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <form onSubmit={add} className="card-pad grid gap-4 sm:grid-cols-2">
            <h2 className="text-base font-semibold sm:col-span-2">Tambah satu siswa</h2>
            <label className="label">NISN<input className="field" required inputMode="numeric" pattern="[0-9]+" title="NISN harus berupa angka" autoComplete="off" {...field('nisn')} /></label>
            <label className="label">Nama<input className="field" required autoComplete="off" {...field('name')} /></label>
            <label className="label">Kelas<input className="field" required autoComplete="off" {...field('className')} /></label>
            <PasswordField label="Password" value={form.password} onChange={(password) => setForm({ ...form, password })} />
            <div className="sm:col-span-2"><button disabled={busy} className="btn btn-primary">Tambah siswa</button></div>
          </form>
          <div className="card-pad space-y-4">
            <h2 className="text-base font-semibold">Impor banyak siswa (CSV)</h2>
            <p className="hint mt-0 font-mono">Kolom: nisn,nama,kelas,password</p>
            <p className="hint mt-0">
              Di Excel, ubah format kolom NISN menjadi Text agar angka 0 di depan tidak hilang, lalu simpan sebagai CSV.
            </p>
            <a className="link text-sm" href={`${import.meta.env.BASE_URL}templates/template-siswa.csv`} download>Unduh template CSV</a>
            <label className="label">
              Berkas CSV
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
        </div>
        {rowErrors.length > 0 && <RowErrors errors={rowErrors} />}
        {target && (
          <form onSubmit={reset} className="card flex flex-wrap items-end gap-3 border-brand/40 p-4">
            <div className="min-w-64 flex-1">
              <PasswordField label={`Password baru untuk ${target.name} (${target.nisn})`} value={password} onChange={setPassword} />
            </div>
            <button className="btn btn-primary md:min-h-10" disabled={busy}>Simpan</button>
            <button type="button" className="btn md:min-h-10" onClick={() => setTarget(undefined)}>Batal</button>
          </form>
        )}
        <div className="flex flex-wrap items-end gap-4">
          <label className="label w-56">
            Filter kelas
            <select className="field" value={klass} onChange={(e) => setKlass(e.target.value)}>
              <option value="">Semua kelas</option>
              {classes.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="label w-72">
            Cari nama atau NISN
            <input className="field" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>NISN</th><th>Nama</th><th>Kelas</th><th>Status</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              {shown.length === 0 && (
                <tr><td colSpan={5} className="text-center text-muted">{rows.length ? 'Tidak ada siswa yang cocok' : 'Belum ada siswa'}</td></tr>
              )}
              {shown.map((s) => (
                <tr key={s.nisn}>
                  <td className="num">{s.nisn}</td><td className="font-medium">{s.name}</td><td>{s.className}</td>
                  <td><span className={`badge ${s.active ? 'badge-ok' : 'badge-neutral'}`}>{s.active ? 'Aktif' : 'Nonaktif'}</span></td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-sm" disabled={busy} onClick={() => { setTarget(s); setPassword('') }}>Reset password</button>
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
