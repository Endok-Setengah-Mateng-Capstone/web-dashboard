import katex from 'katex'
import 'katex/dist/katex.min.css'
import { useLayoutEffect, useRef } from 'react'
import { FORMULA_RULE, mathSegments, refusedFormulas, shownOnPhone } from '../math'

// KaTeX builds the span's DOM itself; React never injects an HTML string. `trust: false` (the default)
// keeps \href, \url and \html* commands out; a formula it cannot parse is shown in red.
function Formula({ tex }: { tex: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    if (ref.current) katex.render(tex, ref.current, { throwOnError: false, trust: false })
  }, [tex])
  return <span ref={ref} />
}

/** Text with inline `$...$` LaTeX, rendered like the student app. */
export default function MathText({ text }: { text: string }) {
  let nth = 0
  return (
    <>
      {mathSegments(text).map((g, i) =>
        !g.math ? (
          <span key={i}>{g.s}</span>
        ) : shownOnPhone(g.s, nth++) ? (
          <Formula key={i} tex={g.s} />
        ) : (
          <span key={i} className="text-bad" title={`Rumus ini tidak akan tampil di HP siswa. ${FORMULA_RULE}`}>
            {`$${g.s}$`}
          </span>
        ),
      )}
    </>
  )
}

/**
 * Visible warning listing, per part ("Soal", "Opsi B"), the formulas the student app will show as
 * raw source. Renders nothing when every formula renders; saving stays allowed, the teacher decides.
 */
export function FormulaWarning({ parts }: { parts: { label: string; text: string }[] }) {
  const bad = parts.map((p) => ({ label: p.label, f: refusedFormulas(p.text) })).filter((p) => p.f.length > 0)
  if (bad.length === 0) return null
  return (
    <div role="status" className="alert alert-warn space-y-1">
      <p className="font-medium">Rumus berikut tidak akan tampil di HP siswa, siswa hanya melihat teks mentahnya:</p>
      <ul className="list-disc pl-5">
        {bad.map((p) => (
          <li key={p.label} className="break-words">
            {p.label}: <code>{p.f.map((f) => `$${f}$`).join(', ')}</code>
          </li>
        ))}
      </ul>
      <p>{FORMULA_RULE}</p>
    </div>
  )
}
