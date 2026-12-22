import katex from 'katex'
import 'katex/dist/katex.min.css'
import { useLayoutEffect, useRef } from 'react'
import { formulaAllowed, mathSegments } from '../math'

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
  return (
    <>
      {mathSegments(text).map((g, i) =>
        !g.math ? (
          <span key={i}>{g.s}</span>
        ) : formulaAllowed(g.s) ? (
          <Formula key={i} tex={g.s} />
        ) : (
          <span key={i} className="text-bad" title="Rumus ini tidak akan tampil di HP siswa: maksimal 300 karakter, tanpa definisi makro, \romannumeral, perintah ber-@, \multicolumn, tanda % tanpa \, atau pengulangan kolom *{n} di array">
            {`$${g.s}$`}
          </span>
        ),
      )}
    </>
  )
}
