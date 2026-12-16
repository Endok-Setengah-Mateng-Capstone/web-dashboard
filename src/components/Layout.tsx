import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useState, type ReactNode } from 'react'
import { api, ApiError } from '../api'
import { roleLabel, type Me } from '../types'

// Decorative 24px stroke icons (Lucide shapes); the link text is the accessible name.
const Icon = ({ children }: { children: ReactNode }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
)
const ExamIcon = () => (
  <Icon><rect width="8" height="4" x="8" y="2" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M12 11h4M12 16h4M8 11h.01M8 16h.01" /></Icon>
)
const TeacherIcon = () => (
  <Icon><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></Icon>
)
const StudentIcon = () => (
  <Icon><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></Icon>
)
const LogoutIcon = () => (
  <Icon><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></Icon>
)

const link = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-11 items-center gap-2.5 rounded-ctl px-3.5 text-sm font-semibold transition-colors duration-150 md:min-h-10 ${
    isActive ? 'bg-brand text-white' : 'text-white/80 hover:bg-white/10 hover:text-white'
  }`

const GroupLabel = ({ children }: { children: ReactNode }) => (
  <p aria-hidden="true" className="hidden px-2.5 pt-4 pb-1.5 text-[11px] font-semibold tracking-wide text-white/55 uppercase md:block">{children}</p>
)

const subpages: Record<string, string> = {
  edit: 'Ubah Ujian', questions: 'Soal', readiness: 'Kesiapan', live: 'Monitor', review: 'Pelanggaran', results: 'Hasil',
  accounts: 'Akun Guru', students: 'Siswa',
}

// Breadcrumb label for the current route; mirrors the routes in App.tsx.
function pageLabel(pathname: string) {
  const [a, b, c, d] = pathname.split('/').filter(Boolean)
  if (!a) return 'Daftar Ujian'
  if (a === 'admin') return subpages[b] ?? 'Administrasi'
  if (b === 'new') return 'Buat Ujian'
  if (!c) return 'Detail Ujian'
  return d ? 'Histori Siswa' : subpages[c] ?? 'Detail Ujian'
}

export default function Layout({ me }: { me: Me }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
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
  return (
    <div className="min-h-screen md:grid md:grid-cols-[16rem_1fr]">
      <aside className="bg-nav text-white">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 md:sticky md:top-0 md:h-screen md:flex-col md:flex-nowrap md:items-stretch md:px-3.5 md:py-6">
          <div className="flex items-center gap-3 md:px-1.5 md:pb-3">
            <span aria-hidden="true" className="grid size-10 place-items-center rounded-ctl bg-brand text-sm font-bold">M3</span>
            <span className="leading-tight">
              <span className="block text-[15px] font-bold">MAN 3 Merangin</span>
              <span className="block text-xs text-white/70">Panel Guru</span>
            </span>
          </div>
          <nav className="order-last flex w-full flex-wrap gap-1 md:order-none md:flex-col" aria-label="Menu utama">
            <GroupLabel>Ruang kerja</GroupLabel>
            <NavLink className={link} to="/" end><ExamIcon />Ujian</NavLink>
            {me.role === 'ADMIN' && (
              <>
                <GroupLabel>Administrasi</GroupLabel>
                <NavLink className={link} to="/admin/accounts"><TeacherIcon />Akun Guru</NavLink>
                <NavLink className={link} to="/admin/students"><StudentIcon />Siswa</NavLink>
              </>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-3 md:mt-auto md:ml-0 md:flex-col md:items-stretch">
            <span className="truncate text-sm font-semibold md:px-1.5">{me.name}</span>
            <button type="button" onClick={logout} className="btn btn-sm border-white bg-white md:w-full md:min-h-10">
              <LogoutIcon />Keluar
            </button>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="flex min-h-14 items-center justify-between gap-4 border-b border-line bg-surface px-4 md:min-h-[72px] md:px-9">
          <nav aria-label="Jejak halaman" className="min-w-0 truncate text-sm text-muted">
            <Link to="/" className="hover:text-ink">Panel Guru</Link>
            <span aria-hidden="true" className="mx-2">/</span>
            <span aria-current="page" className="text-ink">{pageLabel(pathname)}</span>
          </nav>
          <p className="shrink-0 text-xs font-semibold tracking-wide text-muted">{roleLabel(me.role)}</p>
        </header>
        {logoutError && (
          <div role="alert" className="alert alert-bad mx-4 mt-4 md:mx-9">
            Gagal keluar, coba lagi.
          </div>
        )}
        <main className="mx-auto max-w-[1200px] px-4 py-6 md:px-9 md:py-10">
          <Outlet context={me} />
        </main>
      </div>
    </div>
  )
}
