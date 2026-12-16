import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../api'
import PasswordField from '../components/PasswordField'
import type { Account } from '../types'

export default function Accounts() {
  const [rows, setRows] = useState<Account[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ username: '', name: '', password: '' })
  const field = (k: keyof typeof form) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value }),
  })

  useEffect(() => {
    api.get<Account[]>('/api/guru/admin/accounts').then(setRows, (e: Error) => setError(e.message))
  }, [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const a = await api.send<Account>('POST', '/api/guru/admin/accounts', form)
      setRows((r) => [...r, a])
      setForm({ username: '', name: '', password: '' })
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1 className="page-title">Akun Guru</h1>
          <p className="page-sub">{rows.length} akun</p>
        </div>
      </div>
      {error && <p role="alert" className="alert alert-bad mb-4">{error}</p>}
      <form onSubmit={submit} className="card mb-6 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
        <label className="label">Username<input className="field" required autoComplete="off" {...field('username')} /></label>
        <label className="label">Nama<input className="field" required {...field('name')} /></label>
        <PasswordField label="Password" value={form.password} onChange={(password) => setForm({ ...form, password })} />
        <button disabled={busy} className="btn btn-primary md:min-h-10">Tambah guru</button>
      </form>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Username</th><th>Nama</th><th>Peran</th></tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id}>
                <td className="num">{a.username}</td>
                <td className="font-medium">{a.name}</td>
                <td><span className={`badge ${a.role === 'ADMIN' ? 'badge-ok' : 'badge-neutral'}`}>{a.role}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
