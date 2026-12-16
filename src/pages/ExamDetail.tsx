import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, errorMessage } from '../api'
import { copyText } from '../clipboard'
import type { Exam } from '../types'

const links = [['questions', 'Soal'], ['readiness', 'Kesiapan'], ['live', 'Monitor'], ['review', 'Pelanggaran'], ['results', 'Hasil']]

export default function ExamDetail() {
  const id = encodeURIComponent(useParams().id ?? '')
  const [exam, setExam] = useState<Exam>()
  const [note, setNote] = useState<{ ok: boolean; text: string }>()
  const [pending, setPending] = useState(false)
  const [customToken, setCustomToken] = useState('')
  const tokenRef = useRef<HTMLParagraphElement>(null)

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
    if (await copyText(token)) return setNote({ ok: true, text: 'Token disalin' })
    // Select the token so the user only has to press Ctrl+C.
    const range = document.createRange()
    range.selectNodeContents(tokenRef.current!)
    window.getSelection()?.removeAllRanges()
    window.getSelection()?.addRange(range)
    setNote({ ok: false, text: 'Gagal menyalin otomatis. Token sudah dipilih, tekan Ctrl+C.' })
  }

  const published = exam?.status === 'PUBLISHED'
  return (
    <div className="space-y-6">
      {note && (note.ok ? <p role="status" className="alert alert-ok">{note.text}</p> : <p role="alert" className="alert alert-bad">{note.text}</p>)}
      {exam ? (
        <>
          <header className="space-y-3">
            <p className="eyebrow">{exam.subject}{exam.className ? ` - ${exam.className}` : ' - Semua kelas'}</p>
            <h1 className="page-title text-3xl">{exam.title}</h1>
            <p className="num text-sm text-muted">{exam.startWib} s/d {exam.endWib}</p>
            <div className="flex flex-wrap gap-2 text-sm">
              <span className={`badge ${published ? 'badge-ok' : 'badge-neutral'}`}>Status: {published ? 'Diterbitkan' : 'Draf'}</span>
              <span className="badge badge-neutral before:hidden">Versi: {exam.version}</span>
              <span className="badge badge-neutral before:hidden">Soal: {exam.questionCount}</span>
            </div>
          </header>

          <nav aria-label="Bagian ujian" className="flex flex-wrap gap-2 border-b border-line pb-4">
            {links.map(([p, label]) => (
              <Link key={p} to={`/exams/${id}/${p}`} className="btn">{label}</Link>
            ))}
          </nav>

          <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            {exam.token && (
              <div className="card-pad flex flex-col justify-between gap-4">
                <p id="token-label" className="eyebrow">Token ujian</p>
                <p ref={tokenRef} aria-labelledby="token-label" className="font-mono select-all text-4xl font-medium tracking-[0.15em] break-all text-brand">{exam.token}</p>
                <div>
                  <button className="btn" onClick={() => copy(exam.token!)}>
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></svg>
                    Salin token
                  </button>
                </div>
              </div>
            )}
            <div className="card-pad space-y-4">
              <h2 className="text-base font-semibold">Penerbitan</h2>
              <div>
                <label htmlFor="custom-token" className="label">Token ujian (opsional)</label>
                <input
                  id="custom-token"
                  className="field font-mono tracking-wider"
                  autoComplete="off"
                  spellCheck={false}
                  value={customToken}
                  onChange={(e) => setCustomToken(e.target.value)}
                />
                {customToken.trim().length > 0 && customToken.trim().length < 10 && (
                  <p role="status" className="mt-1.5 text-xs text-warn">Token pendek lebih mudah ditebak</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {!published && (
                  <button className="btn btn-primary" disabled={pending} onClick={() => act('publish', (e) => `Ujian diterbitkan, versi ${e.version}`)}>Terbitkan</button>
                )}
                {published && (
                  <>
                    <button
                      className="btn"
                      disabled={pending}
                      onClick={() => window.confirm('Token lama tidak berlaku lagi. Lanjutkan?') && act('regenerate-token', (e) => `Token baru dibuat, versi ${e.version}`)}
                    >
                      Buat token baru
                    </button>
                    <button className="btn btn-danger" disabled={pending} onClick={() => act('unpublish', () => 'Penerbitan dibatalkan')}>Batalkan terbit</button>
                  </>
                )}
              </div>
            </div>
          </section>
        </>
      ) : (
        !note && <p className="loading">Memuat...</p>
      )}
    </div>
  )
}
