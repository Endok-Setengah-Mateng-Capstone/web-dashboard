import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { ApiError, api, setOnUnauthorized } from './api'
import Layout from './components/Layout'
import ExamDetail from './pages/ExamDetail'
import ExamForm from './pages/ExamForm'
import Exams from './pages/Exams'
import Login from './pages/Login'
import Accounts from './pages/Accounts'
import Students from './pages/Students'
import Questions from './pages/Questions'
import Results from './pages/Results'
import Review from './pages/Review'
import ReviewStudent from './pages/ReviewStudent'
import Live from './pages/Live'
import Readiness from './pages/Readiness'
import type { Me } from './types'

function RequireAuth() {
  const navigate = useNavigate()
  const [me, setMe] = useState<Me>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    // Any 401 (initial check or a later call after the session expired) sends the user to /login.
    setOnUnauthorized(() => navigate('/login', { replace: true }))
    setFailed(false)
    api.get<Me>('/api/guru/me').then(setMe, (e: unknown) => setFailed(!(e instanceof ApiError && e.status === 401)))
    return () => setOnUnauthorized(() => {})
  }, [navigate, attempt])
  if (me) return <Layout me={me} />
  if (failed)
    return (
      <div className="grid min-h-screen place-items-center p-4">
        <div className="card-pad w-full max-w-sm text-center">
          <p role="alert" className="text-sm text-bad">Gagal memuat data, coba lagi.</p>
          <button className="btn mt-4" onClick={() => setAttempt((n) => n + 1)}>Muat ulang</button>
        </div>
      </div>
    )
  return <p className="loading grid min-h-screen place-items-center">Memuat...</p>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth />}>
        <Route index element={<Exams />} />
        <Route path="exams/new" element={<ExamForm />} />
        <Route path="exams/:id" element={<ExamDetail />} />
        <Route path="exams/:id/edit" element={<ExamForm />} />
        <Route path="exams/:id/questions" element={<Questions />} />
        <Route path="exams/:id/review" element={<Review />} />
        <Route path="exams/:id/review/:nisn" element={<ReviewStudent />} />
        <Route path="exams/:id/live" element={<Live />} />
        <Route path="exams/:id/readiness" element={<Readiness />} />
        <Route path="exams/:id/results" element={<Results />} />
        <Route path="admin/accounts" element={<Accounts />} />
        <Route path="admin/students" element={<Students />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
