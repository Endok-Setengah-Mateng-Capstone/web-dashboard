import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { api, ApiError } from '../api'
import type { Me } from '../types'

export default function Layout({ me }: { me: Me }) {
  const navigate = useNavigate()
  const [logoutError, setLogoutError] = useState(false)
  const logout = async () => {
    setLogoutError(false)
    try {
      await api.send('POST', '/api/guru/logout')
    } catch (err) {
      // 401 means the session is already gone; anything else may leave it alive, so stay and tell the user.
      if (!(err instanceof ApiError && err.status === 401)) return setLogoutError(true)
    }
    navigate('/login', { replace: true })
  }
  const link = 'px-3 py-1 rounded hover:bg-slate-200'
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex items-center gap-4 border-b bg-white px-4 py-2">
        <nav className="flex gap-2" aria-label="Menu utama">
          <NavLink className={link} to="/" end>Ujian</NavLink>
          {me.role === 'ADMIN' && (
            <>
              <NavLink className={link} to="/admin/accounts">Akun Guru</NavLink>
              <NavLink className={link} to="/admin/students">Siswa</NavLink>
            </>
          )}
        </nav>
        <span className="ml-auto">{me.name}</span>
        <button type="button" onClick={logout} className="rounded px-3 py-1 hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600">Keluar</button>
      </header>
      {logoutError && (
        <div role="alert" className="m-4 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          Gagal keluar, coba lagi.
        </div>
      )}
      <main className="p-4">
        <Outlet />
      </main>
    </div>
  )
}
