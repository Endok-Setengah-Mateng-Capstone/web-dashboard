import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { api, ApiError, errorMessage } from '../api'
import RowErrors from '../components/RowErrors'
import type { Exam, ImportResult, Question, RowError } from '../types'

const MAX_IMAGE = 307200
const field = 'mt-1 w-full rounded border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-600'
const btn = 'rounded border px-3 py-1 disabled:opacity-50'
const letter = (i: number) => String.fromCharCode(65 + i)
const poin = (n: number) => `${String(n).replace('.', ',')} poin`

interface Opt { text: string; correct: boolean }
const blank = (): Opt[] => [{ text: '', correct: false }, { text: '', correct: false }]

export default function Questions() {
  const id = encodeURIComponent(useParams().id ?? '')
  const [exam, setExam] = useState<Exam>()
  const [questions, setQuestions] = useState<Question[]>([])
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [rowErrors, setRowErrors] = useState<RowError[]>([])
  const [info, setInfo] = useState('')
  const [pending, setPending] = useState(false)

  const [editing, setEditing] = useState<Question>()
  const [text, setText] = useState('')
  const [qtype, setQtype] = useState<'SINGLE' | 'MULTI'>('SINGLE')
  const [points, setPoints] = useState('1')
  const [opts, setOpts] = useState<Opt[]>(blank)
  const [image, setImage] = useState<File>()
  const [removeImage, setRemoveImage] = useState(false)
  const [csv, setCsv] = useState<File>()
  const [formKey, setFormKey] = useState(0) // remounts the image input to clear it
  const [csvKey, setCsvKey] = useState(0) // remounts the CSV input; cleared together with `csv`

  const load = useCallback(async () => {
    try {
      const [e, q] = await Promise.all([
        api.get<Exam>(`/api/guru/exams/${id}`),
        api.get<Question[]>(`/api/guru/exams/${id}/questions`),
      ])
      setExam(e)
      setQuestions(q)
      setLoadError('')
    } catch (err) {
      setLoadError(errorMessage(err))
    }
  }, [id])
  useEffect(() => {
    void load()
  }, [load])

  function reset() {
    setEditing(undefined)
    setText('')
    setQtype('SINGLE')
    setPoints('1')
    setOpts(blank())
    setImage(undefined)
    setRemoveImage(false)
    setFormKey((k) => k + 1)
  }

  function edit(q: Question) {
    setEditing(q)
    setText(q.text)
    setQtype(q.qtype)
    setPoints(String(q.points))
    setOpts(q.options.map((o) => ({ text: o.text, correct: o.isCorrect })))
    setImage(undefined)
    setRemoveImage(false)
    setFormKey((k) => k + 1)
    setError('')
  }

  function changeType(t: 'SINGLE' | 'MULTI') {
    setQtype(t)
    if (t === 'SINGLE') {
      const first = opts.findIndex((o) => o.correct)
      setOpts(opts.map((o, i) => ({ ...o, correct: i === first })))
    }
  }

  const setOpt = (i: number, patch: Partial<Opt>) => setOpts(opts.map((o, j) => (j === i ? { ...o, ...patch } : o)))
  const markCorrect = (i: number, on: boolean) =>
    setOpts(opts.map((o, j) => (qtype === 'SINGLE' ? { ...o, correct: j === i } : j === i ? { ...o, correct: on } : o)))

  function pickImage(f: File | undefined) {
    setError('')
    if (f && !['image/jpeg', 'image/png'].includes(f.type)) {
      setError('Gambar harus JPEG atau PNG')
      setImage(undefined)
      setFormKey((k) => k + 1)
      return
    }
    if (f && f.size > MAX_IMAGE) {
      setError('Gambar maksimal 300 KB')
      setImage(undefined)
      setFormKey((k) => k + 1)
      return
    }
    setImage(f)
  }

  async function run(fn: () => Promise<void>) {
    setPending(true)
    setError('')
    setRowErrors([])
    setInfo('')
    try {
      await fn()
    } catch (err) {
      const errs = err instanceof ApiError ? (err.body as { errors?: RowError[] } | undefined)?.errors : undefined
      if (Array.isArray(errs)) {
        setRowErrors(errs)
        setError('Impor gagal, periksa baris berikut.')
      } else setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    void run(async () => {
      const fd = new FormData()
      fd.append('text', text)
      fd.append('qtype', qtype)
      fd.append('points', points)
      opts.forEach((o, i) => {
        fd.append('option_text', o.text)
        if (o.correct) fd.append('correct', String(i))
      })
      if (image) fd.append('image', image)
      if (editing && removeImage) fd.append('remove_image', '1')
      await (editing
        ? api.send('PUT', `/api/guru/questions/${encodeURIComponent(editing.id)}`, fd)
        : api.send('POST', `/api/guru/exams/${id}/questions`, fd))
      reset()
      await load()
    })
  }

  function remove(q: Question) {
    if (!confirm(`Hapus soal nomor ${q.no}?`)) return
    void run(async () => {
      await api.send('DELETE', `/api/guru/questions/${encodeURIComponent(q.id)}`)
      if (editing?.id === q.id) reset()
      await load()
    })
  }

  function importCsv(e: FormEvent) {
    e.preventDefault()
    if (!csv) return setError('Pilih berkas CSV dulu')
    void run(async () => {
      const fd = new FormData()
      fd.append('file', csv)
      const r = await api.send<ImportResult>('POST', `/api/guru/exams/${id}/questions/import`, fd)
      setInfo(`${r.imported} soal berhasil diimpor`)
      setCsv(undefined)
      setCsvKey((k) => k + 1)
      await load()
    })
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Soal{exam ? `: ${exam.title}` : ''}</h1>
      {exam?.status === 'PUBLISHED' && (
        <p className="rounded border border-amber-300 bg-amber-50 px-3 py-2 text-sm">
          Mengubah soal akan menerbitkan versi baru; siswa akan mengunduh ulang
        </p>
      )}
      {loadError && <p role="alert" className="text-red-800">{loadError}</p>}
      {error && (
        <div role="alert" className="rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </div>
      )}
      {info && <p role="status" className="text-green-800">{info}</p>}
      {rowErrors.length > 0 && <RowErrors errors={rowErrors} />}

      <ul className="space-y-3">
        {questions.map((q) => (
          <li key={q.id} className="rounded border bg-white p-3">
            <div className="text-sm text-slate-600">
              No. {q.no} · {q.qtype === 'SINGLE' ? 'PG' : 'PG Kompleks'} · {poin(q.points)}
            </div>
            <p className="mt-1 whitespace-pre-wrap">{q.text}</p>
            {q.hasImage && (
              <img src={`/api/guru/questions/${encodeURIComponent(q.id)}/image`} alt={`Gambar soal ${q.no}`} className="mt-2 max-h-40" />
            )}
            <ul className="mt-2 text-sm">
              {q.options.map((o, i) => (
                <li key={o.id} className={o.isCorrect ? 'font-semibold text-green-800' : ''}>
                  {letter(i)}. {o.text}
                  {o.isCorrect && ' (kunci)'}
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <button className={btn} disabled={pending} onClick={() => edit(q)}>Ubah soal {q.no}</button>
              <button className={btn} disabled={pending} onClick={() => remove(q)}>Hapus soal {q.no}</button>
            </div>
          </li>
        ))}
      </ul>

      <form onSubmit={submit} className="space-y-3 rounded border bg-white p-4">
        <h2 className="font-semibold">{editing ? `Ubah soal ${editing.no}` : 'Tambah soal'}</h2>
        <label className="block text-sm font-medium">
          Teks soal
          <textarea className={field} value={text} onChange={(e) => setText(e.target.value)} required rows={3} />
        </label>
        <label className="block text-sm font-medium">
          Tipe soal
          <select className={field} value={qtype} onChange={(e) => changeType(e.target.value as 'SINGLE' | 'MULTI')}>
            <option value="SINGLE">PG (satu jawaban)</option>
            <option value="MULTI">PG Kompleks (banyak jawaban)</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          Bobot (poin)
          <input className={field} type="number" step="0.01" min="0.01" max="100" value={points} onChange={(e) => setPoints(e.target.value)} required />
        </label>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Pilihan jawaban (centang kunci)</legend>
          {opts.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type={qtype === 'SINGLE' ? 'radio' : 'checkbox'}
                name="correct"
                aria-label={`Kunci opsi ${letter(i)}`}
                checked={o.correct}
                onChange={(e) => markCorrect(i, e.target.checked)}
              />
              <input className={field} aria-label={`Opsi ${letter(i)}`} value={o.text} onChange={(e) => setOpt(i, { text: e.target.value })} required placeholder={`Opsi ${letter(i)}`} />
              <button type="button" className={btn} disabled={opts.length <= 2} onClick={() => setOpts(opts.filter((_, j) => j !== i))}>
                Hapus opsi {letter(i)}
              </button>
            </div>
          ))}
          <button type="button" className={btn} disabled={opts.length >= 6} onClick={() => setOpts([...opts, { text: '', correct: false }])}>
            Tambah opsi
          </button>
        </fieldset>
        <label className="block text-sm font-medium">
          Gambar (opsional, JPEG/PNG, maks. 300 KB)
          <input key={formKey} className={field} type="file" accept="image/jpeg,image/png" onChange={(e) => pickImage(e.target.files?.[0])} />
        </label>
        {editing?.hasImage && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} />
            Hapus gambar
          </label>
        )}
        <div className="flex gap-2">
          <button type="submit" disabled={pending} className="rounded bg-blue-700 px-3 py-2 font-medium text-white disabled:opacity-50">
            {editing ? 'Simpan perubahan' : 'Simpan soal'}
          </button>
          {editing && <button type="button" className={btn} disabled={pending} onClick={reset}>Batal ubah</button>}
        </div>
      </form>

      <form onSubmit={importCsv} className="space-y-3 rounded border bg-white p-4">
        <h2 className="font-semibold">Impor soal dari CSV</h2>
        <p className="text-sm text-slate-600">Kolom: soal;tipe;opsi_a;opsi_b;opsi_c;opsi_d;opsi_e;kunci;poin (poin opsional)</p>
        <label className="block text-sm font-medium">
          Berkas CSV
        <input key={csvKey} className={field} type="file" accept=".csv,text/csv" onChange={(e) => setCsv(e.target.files?.[0])} />
        </label>
        <button type="submit" disabled={pending} className="rounded bg-blue-700 px-3 py-2 font-medium text-white disabled:opacity-50">
          Impor
        </button>
      </form>
    </div>
  )
}
