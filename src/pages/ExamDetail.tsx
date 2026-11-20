import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, errorMessage } from '../api'
import type { Exam } from '../types'

const links = [['questions', 'Soal'], ['readiness', 'Kesiapan'], ['live', 'Monitor'], ['review', 'Pelanggaran'], ['results', 'Hasil']]

export default function ExamDetail() {
  const id = encodeURIComponent(useParams().id ?? '')
  const [exam, setExam] = useState<Exam>()
  const [note, setNote] = useState<{ ok: boolean; text: string }>()
  const [pending, setPending] = useState(false)
  const [customToken, setCustomToken] = useState('')

  useEffect(() => {
    api.get<Exam>(`/api/guru/exams/${id}`).then(setExam, (e) => setNote({ ok: false, text: errorMessage(e) }))
  }, [id])

  async function act(action: string, done: (e: Exam) => string) {
    setPending(true)
    setNote(undefined)
    try {
      const t = customToken.trim()
      const e = await api.send<Exam>('POST', `/api/guru/exams/${id}/${action}`, t && action !== 'unpublish' ? { token: t } : {})
      setExam(e)
      if (action !== 'unpublish') setCustomToken('')
      setNote({ ok: true, text: done(e) })
    } catch (e) {
      setNote({ ok: false, text: errorMessage(e) })
    } finally {
      setPending(false)
    }
  }

  async function copy(token: string) {
    try {
      await navigator.clipboard.writeText(token)
      setNote({ ok: true, text: 'Token disalin' })
    } catch {
      setNote({ ok: false, text: 'Gagal menyalin, salin token secara manual' })
    }
  }

  const published = exam?.status === 'PUBLISHED'
  const btn = 'rounded border px-3 py-1 disabled:opacity-50'
  return (
    <div className="space-y-4">
      {note && (note.ok ? <p role="status">{note.text}</p> : <p role="alert" className="text-red-700">{note.text}</p>)}
      {exam ? (
        <>
          <h1 className="text-xl font-semibold">{exam.title}</h1>
          <p>{exam.subject}{exam.className ? ` - ${exam.className}` : ' - Semua kelas'}</p>
          <p>{exam.startWib} s/d {exam.endWib}</p>
          <p>Status: {published ? 'Diterbitkan' : 'Draf'} | Versi: {exam.version} | Soal: {exam.questionCount}</p>
          {exam.token && (
            <div>
              <p id="token-label">Token ujian</p>
              <p aria-labelledby="token-label" className="font-mono text-3xl tracking-widest">{exam.token}</p>
              <button className={`${btn} mt-2`} onClick={() => copy(exam.token!)}>Salin token</button>
            </div>
          )}
          <div>
            <label htmlFor="custom-token" className="block">Token ujian (opsional)</label>
            <input
              id="custom-token"
              className="rounded border px-2 py-1 font-mono"
              autoComplete="off"
              spellCheck={false}
              value={customToken}
              onChange={(e) => setCustomToken(e.target.value)}
            />
            {customToken.trim().length > 0 && customToken.trim().length < 10 && (
              <p role="status" className="text-amber-700">Token pendek lebih mudah ditebak</p>
            )}
          </div>
          <div className="flex gap-2">
            {!published && (
              <button className={btn} disabled={pending} onClick={() => act('publish', (e) => `Ujian diterbitkan, versi ${e.version}`)}>Terbitkan</button>
            )}
            {published && (
              <>
                <button
                  className={btn}
                  disabled={pending}
                  onClick={() => window.confirm('Token lama tidak berlaku lagi. Lanjutkan?') && act('regenerate-token', (e) => `Token baru dibuat, versi ${e.version}`)}
                >
                  Buat token baru
                </button>
                <button className={btn} disabled={pending} onClick={() => act('unpublish', () => 'Penerbitan dibatalkan')}>Batalkan terbit</button>
              </>
            )}
          </div>
          <nav className="flex gap-4 underline">
            {links.map(([p, label]) => <Link key={p} to={`/exams/${id}/${p}`}>{label}</Link>)}
          </nav>
        </>
      ) : (
        !note && <p>Memuat...</p>
      )}
    </div>
  )
}
