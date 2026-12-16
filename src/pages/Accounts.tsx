import { useEffect, useState, type FormEvent } from 'react'
import { useOutletContext } from 'react-router-dom'
import { api } from '../api'
import PasswordField from '../components/PasswordField'
import { roleLabel, type Account, type Me } from '../types'

export default function Accounts() {
  const me = useOutletContext<Me | undefined>()
  const [rows, setRows] = useState<Account[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ username: '', name: '', password: '' })
  const [target, setTarget] = useState<Account>()
  const [password, setPassword] = useState('')
  const field = (k: keyof typeof form) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value }),
  })

  useEffect(() => {
    api.get<Account[]>('/api/guru/admin/accounts').then(setRows, (e: Error) => setError(e.message))
  }, [])

  async function run(fn: () => Promise<void>) {
    setError('')
    setNotice('')
    setBusy(true)
    try {
      await fn()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    return run(async () => {
      const a = await api.send<Account>('POST', '/api/guru/admin/accounts', form)
      setRows((r) => [...r, a])
      setForm({ username: '', name: '', password: '' })
    })
  }

  const reset = (e: FormEvent) => {
    e.preventDefault()
    return run(async () => {
      await api.send('POST', `/api/guru/admin/accounts/${encodeURIComponent(target!.id)}/reset-password`, { password })
      setNotice('Password diganti')
      setTarget(undefined)
      setPassword('')
    })
  }

  const toggle = (a: Account) => {
    if (a.active && !confirm(`Nonaktifkan akun ${a.name}? Guru ini tidak bisa masuk sampai diaktifkan lagi.`)) return
    return run(async () => {
      const r = await api.send<{ active: boolean }>('POST', `/api/guru/admin/accounts/${encodeURIComponent(a.id)}/toggle`)
      setRows((l) => l.map((x) => (x.id === a.id ? { ...x, active: r.active } : x)))
    })
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Akun Guru</h1>
          <p className="page-sub">{rows.length} akun</p>
        </div>
      </div>
      <div className="space-y-4">
        {error && <p role="alert" className="alert alert-bad">{error}</p>}
        {notice && <p role="status" className="alert alert-ok">{notice}</p>}
        <form onSubmit={submit} className="card grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.5fr_auto] lg:items-end">
          <label className="label">Username<input className="field" required autoComplete="off" {...field('username')} /></label>
          <label className="label">Nama<input className="field" required {...field('name')} /></label>
          <PasswordField label="Password" value={form.password} onChange={(p) => setForm({ ...form, password: p })} />
          <button disabled={busy} className="btn btn-primary">Tambah guru</button>
        </form>
        {target && (
          <form onSubmit={reset} className="card flex flex-wrap items-end gap-3 border-brand/40 p-4">
            <div className="min-w-64 flex-1">
              <PasswordField label={`Password baru untuk ${target.name} (${target.username})`} value={password} onChange={setPassword} />
            </div>
            <button className="btn btn-primary" disabled={busy}>Simpan</button>
            <button type="button" className="btn" onClick={() => setTarget(undefined)}>Batal</button>
          </form>
        )}
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Username</th><th>Nama</th><th>Peran</th><th>Status</th><th>Aksi</th></tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className="num">{a.username}</td>
                  <td className="font-medium">{a.name}</td>
                  <td><span className={`badge ${a.role === 'ADMIN' ? 'badge-ok' : 'badge-neutral'}`}>{roleLabel(a.role)}</span></td>
                  <td><span className={`badge ${a.active ? 'badge-ok' : 'badge-neutral'}`}>{a.active ? 'Aktif' : 'Nonaktif'}</span></td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-sm" disabled={busy} onClick={() => { setTarget(a); setPassword('') }}>Reset password</button>
                      {a.id !== me?.id && (
                        <button className={`btn btn-sm ${a.active ? 'btn-danger' : ''}`} disabled={busy} onClick={() => toggle(a)}>
                          {a.active ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                      )}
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
