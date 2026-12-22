import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, ApiError, errorMessage } from '../api'
import MathInput, { type MathField, type OpenPad } from '../components/MathInput'
import MathPad, { KEYS } from '../components/MathPad'
import MathText, { FormulaWarning } from '../components/MathText'
import RowErrors from '../components/RowErrors'
import type { Exam, ImportResult, Question, RowError } from '../types'

const MAX_IMAGE = 5 * 1024 * 1024 // server shrinks it to 1280 px before storing
const templates = `${import.meta.env.BASE_URL}templates/`
const letter = (i: number) => String.fromCharCode(65 + i)
const poin = (n: number) => `${String(n).replace('.', ',')} poin`

const LEAVE = 'Isian soal belum disimpan dan akan hilang. Lanjutkan?'

interface Opt { text: string; correct: boolean }
/** The saveable form fields as one string: unsaved input is a difference from the last snapshot. */
const snap = (text: string, qtype: string, points: string, opts: Opt[], removeImage: boolean) =>
  JSON.stringify([text, qtype, points, opts, removeImage])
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
  const [file, setFile] = useState<File>()
  const [errorUnit, setErrorUnit] = useState<'Baris' | 'Soal'>('Baris')
  const [formKey, setFormKey] = useState(0) // remounts the image input to clear it
  // last focused text field: where toolbar formulas go (the question text until one is focused)
  const target = useRef<MathField | null>(null)
  const textField = useRef<MathField | null>(null)
  const [pad, setPad] = useState<{ tex: string; insert?: string; save: (tex: string) => void; remove?: () => void }>()
  const openPad: OpenPad = (tex, save, remove) => setPad({ tex, save, remove })
  const imageUrl = useMemo(() => (image ? URL.createObjectURL?.(image) : undefined), [image])
  useEffect(() => () => { if (imageUrl) URL.revokeObjectURL(imageUrl) }, [imageUrl])
  const [fileKey, setFileKey] = useState(0) // remounts the import input; cleared together with `file`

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

  const [baseline, setBaseline] = useState(() => snap('', 'SINGLE', '1', blank(), false))
  const dirty = !!image || snap(text, qtype, points, opts, removeImage) !== baseline
  // closing or reloading the tab with unsaved input asks the browser's own question
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  function reset() {
    setBaseline(snap('', 'SINGLE', '1', blank(), false))
    setEditing(undefined)
    setText('')
    setQtype('SINGLE')
    setPoints('1')
    setOpts(blank())
    setImage(undefined)
    setRemoveImage(false)
    setFormKey((k) => k + 1)
  }

  function cancel() {
    if (dirty && !confirm(LEAVE)) return
    reset()
    setError('')
  }

  function edit(q: Question) {
    if (dirty && !confirm(LEAVE)) return
    const o = q.options.map((x) => ({ text: x.text, correct: x.isCorrect }))
    setBaseline(snap(q.text, q.qtype, String(q.points), o, false))
    setEditing(q)
    setText(q.text)
    setQtype(q.qtype)
    setPoints(String(q.points))
    setOpts(o)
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

  const setOpt = (i: number, patch: Partial<Opt>) => setOpts((p) => p.map((o, j) => (j === i ? { ...o, ...patch } : o)))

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
      setError('Gambar maksimal 5 MB')
      setImage(undefined)
      setFormKey((k) => k + 1)
      return
    }
    setImage(f)
  }

  async function run(fn: () => Promise<void>, rows = 'baris') {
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
        setError(`Impor gagal, periksa ${rows} berikut.`)
      } else setError(errorMessage(err))
    } finally {
      setPending(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    // the formula fields are not form controls, so `required` cannot check them
    if (!text.trim()) return setError('Teks soal wajib diisi')
    if (opts.some((o) => !o.text.trim())) return setError('Semua opsi jawaban wajib diisi')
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

  function importFile(e: FormEvent) {
    e.preventDefault()
    if (!file) return setError('Pilih berkas soal dulu')
    const word = file.name.toLowerCase().endsWith('.docx')
    setErrorUnit(word ? 'Soal' : 'Baris')
    void run(async () => {
      const fd = new FormData()
      fd.append('file', file)
      const r = await api.send<ImportResult>('POST', `/api/guru/exams/${id}/questions/${word ? 'import-docx' : 'import'}`, fd)
      setInfo(`${r.imported} soal berhasil diimpor`)
      setFile(undefined)
      setFileKey((k) => k + 1)
      await load()
    }, word ? 'soal' : 'baris')
  }

  return (
    <div className="space-y-6">
      {/* stays on screen while the form scrolls: back, cancel and save are always one tap away */}
      <section aria-label="Aksi soal" className="sticky top-0 z-30 -mx-4 -mt-6 flex flex-wrap items-center gap-3 border-b border-line bg-paper/95 px-4 py-3 backdrop-blur md:-mx-9 md:-mt-10 md:px-9">
        <Link to={`/exams/${id}`} className="btn btn-sm" onClick={(e) => { if (dirty && !confirm(LEAVE)) e.preventDefault() }}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
          Kembali
        </Link>
        <div className="min-w-0 flex-1 basis-48">
          <h1 className="truncate text-xl font-bold text-ink">Soal{exam ? `: ${exam.title}` : ''}</h1>
          <p className="truncate text-xs text-muted">{questions.length} soal · {editing ? `mengubah soal ${editing.no}` : 'menambah soal baru'}</p>
        </div>
        <div className="ml-auto flex gap-2">
          <button type="button" className="btn" disabled={pending || (!editing && !dirty)} onClick={cancel}>Batal</button>
          <button type="submit" form="question-form" className="btn btn-primary" disabled={pending}>
            {editing ? 'Simpan perubahan' : 'Simpan soal'}
          </button>
        </div>
      </section>
      {exam?.status === 'PUBLISHED' && (
        <p className="alert alert-warn">
          Mengubah soal akan menerbitkan versi baru; siswa akan mengunduh ulang
        </p>
      )}
      {loadError && <p role="alert" className="alert alert-bad">{loadError}</p>}
      {error && (
        <div role="alert" className="alert alert-bad">
          {error}
        </div>
      )}
      {info && <p role="status" className="alert alert-ok">{info}</p>}
      {rowErrors.length > 0 && <RowErrors errors={rowErrors} unit={errorUnit} />}

      {pad && (
        <MathPad
          tex={pad.tex}
          insert={pad.insert}
          onSave={(t) => { pad.save(t); setPad(undefined) }}
          onRemove={pad.remove && (() => { pad.remove!(); setPad(undefined) })}
          onClose={() => setPad(undefined)}
        />
      )}
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <ul className="space-y-3">
          {questions.length === 0 && !loadError && <li className="empty">Belum ada soal. Tambah soal lewat formulir atau impor berkas Word/CSV.</li>}
          {questions.map((q) => (
            <li key={q.id} className={`card p-5 transition-colors duration-150 ${editing?.id === q.id ? 'border-brand ring-2 ring-brand/15' : ''}`}>
              <div className="flex gap-4">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-ctl bg-brand-soft font-mono text-sm font-medium text-brand">{q.no}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium tracking-wide text-muted uppercase">
                    No. {q.no} · {q.qtype === 'SINGLE' ? 'PG' : 'PG Kompleks'} · {poin(q.points)}
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap"><MathText text={q.text} /></p>
                  <div className="mt-3 empty:hidden">
                    <FormulaWarning parts={[{ label: 'Soal', text: q.text }, ...q.options.map((o, i) => ({ label: `Opsi ${letter(i)}`, text: o.text }))]} />
                  </div>
                  {q.hasImage && (
                    <img src={`/api/guru/questions/${encodeURIComponent(q.id)}/image`} alt={`Gambar soal ${q.no}`} className="mt-3 max-h-48 rounded-ctl border border-line" />
                  )}
                  <ul className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
                    {q.options.map((o, i) => (
                      <li key={o.id} className={`flex gap-2 rounded-ctl px-2.5 py-1.5 ${o.isCorrect ? 'bg-ok-bg font-medium text-ok' : 'bg-paper'}`}>
                        <span className="font-mono">{letter(i)}.</span>
                        <span>
                          <MathText text={o.text} />
                          {o.isCorrect && ' (kunci)'}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button className="btn btn-sm" disabled={pending} onClick={() => edit(q)}>Ubah soal {q.no}</button>
                    <button className="btn btn-sm btn-danger" disabled={pending} onClick={() => remove(q)}>Hapus soal {q.no}</button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <div className="space-y-6 xl:sticky xl:top-24">
          <form id="question-form" onSubmit={submit} className="card-pad space-y-4">
            <h2 className="text-base font-semibold">{editing ? `Ubah soal ${editing.no}` : 'Tambah soal'}</h2>
            <div role="toolbar" aria-label="Sisipkan rumus" className="flex flex-wrap gap-1.5">
              <button type="button" className="btn btn-sm" onClick={() => setPad({ tex: '', save: (t) => (target.current ?? textField.current)?.insert(t) })}>
                Rumus baru
              </button>
              {KEYS.slice(0, 7).map(([label, name, tex]) => (
                <button key={name} type="button" className="btn btn-sm px-2.5 text-base" aria-label={`Sisipkan ${name}`} title={`Sisipkan ${name}`}
                  onClick={() => setPad({ tex: '', insert: tex, save: (t) => (target.current ?? textField.current)?.insert(t) })}>
                  {label}
                </button>
              ))}
            </div>
            <div className="label">
              Teks soal
              <MathInput label="Teks soal" multiline value={text} onChange={setText} openPad={openPad} onActivate={(f) => (target.current = f)} handle={textField} />
            </div>
            <p className="hint mt-0">
              Pakai tombol di atas untuk menyisipkan pecahan, akar, pangkat, atau simbol. Rumus masuk ke kolom yang terakhir dipilih. Klik rumus di kolom untuk mengubah atau menghapusnya.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <label className="label">
                Tipe soal
                <select className="field" value={qtype} onChange={(e) => changeType(e.target.value as 'SINGLE' | 'MULTI')}>
                  <option value="SINGLE">PG (satu jawaban)</option>
                  <option value="MULTI">PG Kompleks (banyak jawaban)</option>
                </select>
              </label>
              <label className="label">
                Bobot (poin)
                <input className="field num" type="number" step="0.01" min="0.01" max="100" value={points} onChange={(e) => setPoints(e.target.value)} required />
              </label>
            </div>
            <fieldset className="space-y-2">
              <legend className="label mb-2">Pilihan jawaban (centang kunci)</legend>
              {opts.map((o, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type={qtype === 'SINGLE' ? 'radio' : 'checkbox'}
                    name="correct"
                    aria-label={`Kunci opsi ${letter(i)}`}
                    checked={o.correct}
                    onChange={(e) => markCorrect(i, e.target.checked)}
                  />
                  <div className="min-w-0 flex-1">
                    <MathInput label={`Opsi ${letter(i)}`} value={o.text} onChange={(v) => setOpt(i, { text: v })} openPad={openPad} onActivate={(f) => (target.current = f)} />
                  </div>
                  <button type="button" className="btn btn-sm btn-danger shrink-0 px-2" disabled={opts.length <= 2} onClick={() => { target.current = null; setOpts(opts.filter((_, j) => j !== i)) }} aria-label={`Hapus opsi ${letter(i)}`}>
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                  </button>
                </div>
              ))}
              <button type="button" className="btn btn-sm" disabled={opts.length >= 6} onClick={() => setOpts([...opts, { text: '', correct: false }])}>
                Tambah opsi
              </button>
            </fieldset>
            <label className="label">
              Gambar (opsional, JPEG/PNG, maks. 5 MB, otomatis diperkecil)
              <input key={formKey} className="field" type="file" accept="image/jpeg,image/png" onChange={(e) => pickImage(e.target.files?.[0])} />
            </label>
            {editing?.hasImage && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} />
                Hapus gambar
              </label>
            )}
          </form>

          <section aria-label="Pratinjau soal" className="card-pad space-y-3">
            <h2 className="text-base font-semibold">Pratinjau di HP siswa</h2>
            <div className="text-xs font-medium tracking-wide text-muted uppercase">
              {qtype === 'SINGLE' ? 'PG' : 'PG Kompleks'} · {poin(Number(points.replace(',', '.')) || 1)}
            </div>
            <FormulaWarning parts={[{ label: 'Soal', text }, ...opts.map((o, i) => ({ label: `Opsi ${letter(i)}`, text: o.text }))]} />
            {text ? <p className="whitespace-pre-wrap"><MathText text={text} /></p> : <p className="hint mt-0">Teks soal tampil di sini.</p>}
            {(imageUrl || (editing?.hasImage && !removeImage)) && (
              <img
                src={imageUrl ?? `/api/guru/questions/${encodeURIComponent(editing!.id)}/image`}
                alt="Pratinjau gambar soal"
                className="max-h-56 rounded-ctl border border-line"
              />
            )}
            <ul className="space-y-1.5 text-sm">
              {opts.map((o, i) => (
                <li key={i} className="flex gap-2 rounded-ctl border border-line px-2.5 py-1.5">
                  <span className="font-mono font-medium">{letter(i)}</span>
                  <span className="min-w-0 break-words"><MathText text={o.text} /></span>
                </li>
              ))}
            </ul>
          </section>

          <form onSubmit={importFile} className="card-pad space-y-4">
            <h2 className="text-base font-semibold">Impor soal dari Word atau CSV</h2>
            <p className="hint mt-0">
              Word: satu tabel per soal, gambar JPEG/PNG ikut terimpor. CSV: kolom soal;tipe;opsi_a..opsi_e;kunci;poin.
            </p>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <a className="link" href={`${templates}template-soal.docx`} download>Unduh template Word</a>
              <a className="link" href={`${templates}template-soal.csv`} download>Unduh template CSV</a>
            </p>
            <label className="label">
              Berkas soal
              <input key={fileKey} className="field" type="file" accept=".docx,.csv,text/csv" onChange={(e) => setFile(e.target.files?.[0])} />
            </label>
            <button type="submit" disabled={pending} className="btn btn-primary">
              Impor
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
