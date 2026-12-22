import katex from 'katex'
import { useEffect, useRef, useState } from 'react'
import { FORMULA_RULE, formulaAllowed } from '../math'

/**
 * [button text, spoken name, LaTeX]: MathLive's `#?` is an empty box to fill, `#@` takes what is
 * selected or just before the caret. Every key's output must render in the student app: keep in step
 * with the Android test `everyEditorToolbarSnippetRenders`.
 */
export const KEYS: [string, string, string][] = [
  ['a/b', 'pecahan', '\\frac{#@}{#?}'],
  ['√x', 'akar', '\\sqrt{#@}'],
  ['∛x', 'akar pangkat tiga', '\\sqrt[3]{#@}'],
  ['x²', 'kuadrat', '#@^{2}'],
  ['xⁿ', 'pangkat', '#@^{#?}'],
  ['x₁', 'indeks', '#@_{#?}'],
  ['( )', 'kurung', '\\left(#@\\right)'],
  ['π', 'pi', '\\pi'],
  ['×', 'kali', '\\times'],
  ['÷', 'bagi', '\\div'],
  ['±', 'plus minus', '\\pm'],
  ['≤', 'kurang dari sama dengan', '\\le'],
  ['≥', 'lebih dari sama dengan', '\\ge'],
  ['≠', 'tidak sama dengan', '\\ne'],
  ['°', 'derajat', '^{\\circ}'],
  ['∫', 'integral', '\\int_{#?}^{#?}'],
  ['Σ', 'sigma', '\\sum_{#?}^{#?}'],
]

/** The subset of MathLive's element this pad uses. */
interface Field extends HTMLElement {
  value: string
  getValue(format: 'latex-expanded'): string
  executeCommand(cmd: [string, string]): boolean
  mathVirtualKeyboardPolicy: string
}

/** MathLive spellings that the phone's renderer (JLatexMath) does not know. */
const toPhone = (tex: string) =>
  tex.replace(/\\mleft/g, '\\left').replace(/\\mright/g, '\\right').replace(/\\degree(?![A-Za-z])/g, '^{\\circ}').trim()

/**
 * Formula editor in a modal: the teacher builds the formula on screen (fractions, roots stacked as
 * they print) with large keys, never typing LaTeX. MathLive is loaded only when the pad first opens.
 */
export default function MathPad({
  tex, insert, onSave, onRemove, onClose,
}: {
  tex: string // formula being edited, '' for a new one
  insert?: string // key template to apply once the pad is ready (toolbar shortcut)
  onSave: (tex: string) => void
  onRemove?: () => void
  onClose: () => void
}) {
  const box = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDivElement>(null)
  const mf = useRef<Field | null>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')

  // keys pressed before MathLive is ready must not reach the button that opened the pad;
  // focus goes back to that opener when the pad closes
  // read at first render, before the pad takes focus (an effect would see the pad itself on a re-run)
  const [opener] = useState(() => document.activeElement as HTMLElement | null)
  useEffect(() => {
    dialog.current?.focus()
    return () => {
      // after a save the field holds focus already; after Batal/Escape focus fell to <body>
      const now = document.activeElement
      // Chrome still reports the removed formula field as active for a moment
      if (opener?.isConnected && (!now || now === document.body || !now.isConnected)) opener.focus()
    }
  }, [opener])

  useEffect(() => {
    let live = true
    void import('mathlive').then(({ MathfieldElement }) => {
      if (!live) return
      // KaTeX's stylesheet (already loaded) provides the fonts; no keypress sounds
      MathfieldElement.fontsDirectory = null
      MathfieldElement.soundsDirectory = null
      const f = new MathfieldElement() as unknown as Field
      f.mathVirtualKeyboardPolicy = 'manual'
      f.setAttribute('aria-label', 'Isi rumus')
      f.className = 'math-pad-field'
      f.value = tex
      box.current!.replaceChildren(f)
      mf.current = f
      if (insert) f.executeCommand(['insert', insert])
      f.focus()
      setReady(true)
    })
    return () => {
      live = false
    }
  }, [tex, insert])

  function save() {
    const f = mf.current
    if (!f) return
    // expanded: MathLive's own macros (\exponentialE) become standard LaTeX (\mathrm{e})
    const out = toPhone(f.getValue('latex-expanded'))
    if (/\\placeholder/.test(out)) return setError('Isi dulu semua kotak kosong di rumus.')
    if (!out) return onRemove ? onRemove() : onClose()
    if (!formulaAllowed(out)) return setError(`Rumus ini tidak akan tampil di HP siswa. ${FORMULA_RULE}`)
    try {
      katex.renderToString(out, { throwOnError: true })
    } catch {
      return setError('Rumus ini tidak bisa ditampilkan. Periksa lagi, atau hapus bagian yang baru diketik.')
    }
    onSave(out)
  }

  return (
    <div className="fixed inset-0 z-50 grid overflow-y-auto bg-ink/40 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="math-pad-title"
        className="card-pad m-auto w-full max-w-2xl space-y-4"
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
      >
        <h2 id="math-pad-title" className="text-lg font-semibold">Rumus</h2>
        <p className="mt-0 text-sm text-muted">Ketik angka dan huruf seperti biasa. Pakai tombol di bawah untuk pecahan, akar, pangkat, dan simbol. Klik kotak kosong untuk mengisinya.</p>
        {!ready && <p className="hint">Memuat papan rumus…</p>}
        <div ref={box} className="min-h-16 text-2xl" />
        <div role="toolbar" aria-label="Tombol rumus" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {KEYS.map(([text, name, t]) => (
            <button
              key={name}
              type="button"
              className="btn h-14 flex-col gap-0 px-1 text-xl"
              disabled={!ready}
              aria-label={name}
              // keep focus (and the caret) in the formula while a key is pressed with the mouse
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                mf.current?.executeCommand(['insert', t])
                mf.current?.focus()
              }}
            >
              <span aria-hidden="true">{text}</span>
              <span aria-hidden="true" className="text-xs leading-tight font-normal text-muted">{name}</span>
            </button>
          ))}
        </div>
        {error && <p role="alert" className="alert alert-bad">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" disabled={!ready} onClick={save}>{tex ? 'Simpan rumus' : 'Sisipkan rumus'}</button>
          {onRemove && <button type="button" className="btn btn-danger" onClick={onRemove}>Hapus rumus</button>}
          <button type="button" className="btn" onClick={onClose}>Batal</button>
        </div>
      </div>
    </div>
  )
}
