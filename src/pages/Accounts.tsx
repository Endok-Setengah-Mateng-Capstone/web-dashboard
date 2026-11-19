import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../api'
import type { Account } from '../types'

const input = 'rounded border px-2 py-1'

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
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Akun Guru</h1>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col">Username<input className={input} required {...field('username')} /></label>
        <label className="flex flex-col">Nama<input className={input} required {...field('name')} /></label>
        <label className="flex flex-col">Password<input className={input} type="password" required {...field('password')} /></label>
        <button disabled={busy} className="rounded bg-slate-800 px-3 py-1 text-white disabled:opacity-50">Tambah guru</button>
      </form>
      <table className="w-full border text-left">
        <thead className="bg-slate-100">
          <tr><th className="p-2">Username</th><th className="p-2">Nama</th><th className="p-2">Peran</th></tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id} className="border-t"><td className="p-2">{a.username}</td><td className="p-2">{a.name}</td><td className="p-2">{a.role}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
