import { NavLink, Outlet } from 'react-router-dom'
import type { Me } from '../types'

export default function Layout({ me }: { me: Me }) {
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
      </header>
      <main className="p-4">
        <Outlet />
      </main>
    </div>
  )
}
