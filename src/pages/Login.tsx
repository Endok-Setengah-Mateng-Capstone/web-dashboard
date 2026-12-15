import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, errorMessage } from '../api'

export default function Login() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setPending(true)
    setError('')
    try {
      await api.send('POST', '/api/guru/login', { username, password })
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setPending(false)
    }
  }

  return (
    <div className="grid min-h-screen md:grid-cols-[minmax(0,7fr)_minmax(0,9fr)]">
      <aside className="hidden flex-col bg-nav p-14 text-white md:flex">
        <p className="text-xl font-bold"><span aria-hidden="true" className="mr-3">M3</span>MAN 3 Merangin</p>
        <div className="my-auto max-w-md">
          <p className="text-5xl leading-[1.12] font-bold tracking-tight">Kelola ujian dengan lebih mudah.</p>
          <p className="mt-6 text-lg text-white/75">Ruang kerja digital untuk pengelolaan ujian.</p>
        </div>
      </aside>
      <div className="flex items-center justify-center p-6">
        <div className="card-pad w-full max-w-md p-8">
          <p className="text-sm font-semibold text-brand">Selamat datang</p>
          <h1 className="mt-1 text-[2rem] leading-tight font-bold">Masuk</h1>
          <p className="page-sub">Panel Guru MAN 3 Merangin</p>
          <form onSubmit={submit} className="mt-8 space-y-5">
            {error && (
              <div role="alert" className="alert alert-bad">
                {error}
              </div>
            )}
            <label className="label">
              Username
              <input className="field" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required autoFocus />
            </label>
            <label className="label">
              Password
              <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
            </label>
            <button type="submit" disabled={pending} className="btn btn-primary mt-2 w-full md:min-h-11">
              Masuk
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
