export interface Segment {
  math: boolean
  s: string
}

/**
 * Splits question/option text into plain text and inline LaTeX between single `$`.
 * Contract shared with the Android app (MathText.kt), keep both in step:
 * `\$` outside a formula is a literal `$`; a formula ends at the next `$` not preceded by `\`
 * and keeps its content verbatim; an unclosed `$` or an empty `$$` is literal text.
 */
export function mathSegments(text: string): Segment[] {
  const out: Segment[] = []
  let buf = ''
  const flush = () => {
    if (buf) out.push({ math: false, s: buf })
    buf = ''
  }
  for (let i = 0; i < text.length; ) {
    const c = text[i]
    if (c === '\\' && text[i + 1] === '$') {
      buf += '$'
      i += 2
      continue
    }
    if (c === '$') {
      let j = i + 1
      while (j < text.length && !(text[j] === '$' && text[j - 1] !== '\\')) j++
      if (j < text.length && j > i + 1) {
        flush()
        out.push({ math: true, s: text.slice(i + 1, j) })
        i = j + 1
        continue
      }
    }
    buf += c
    i++
  }
  flush()
  return out
}

/**
 * Inverse of mathSegments: `$` in prose becomes `\$`, formulas are wrapped in `$`, empty ones dropped.
 * Prose ending in `\` right before a formula gets a space, else `\$` would read as a literal dollar.
 */
export const joinSegments = (segs: Segment[]) =>
  segs
    .map((g, i) =>
      g.math
        ? (g.s ? `$${g.s}$` : '')
        : g.s.replaceAll('$', '\\$') + (g.s.endsWith('\\') && segs[i + 1]?.math && segs[i + 1].s ? ' ' : ''),
    )
    .join('')

const MAX_LATEX = 300
const FORBIDDEN = /\\(def|edef|gdef|xdef|let|newcommand|renewcommand|providecommand|newenvironment|renewenvironment|DeclareMathOperator|romannumeral|makeatletter|makeatother|multicolumn|multirow|hdotsfor|jlm[A-Za-z]*)(?![A-Za-z])|\\[A-Za-z]*@|(?<!\\)(\\\\)*%/
const COLUMN_ENV = /\\begin\s*\{\s*(array|tabular)/
const REPEAT = /\*\s*[{\d+-]/

/**
 * Whether the student app will render this formula. Same rule as Android's formulaAllowed
 * (MathText.kt): at most 300 characters, no macro definitions, \romannumeral, internal `@`
 * commands, \multicolumn, \multirow, \hdotsfor or unescaped `%` (`\%` is fine), and inside an array
 * or tabular no `*` before a brace, digit or sign (column repetition). The phone shows anything else as raw source; it
 * also drops formulas whose image would be huge, which only it can measure.
 */
export const formulaAllowed = (tex: string) =>
  tex.length <= MAX_LATEX && !FORBIDDEN.test(tex) && !(COLUMN_ENV.test(tex) && REPEAT.test(tex))

/** The student app renders at most this many formulas per question or option text. */
const MAX_FORMULAS = 30

/** Whether the phone renders the `nth` (0-based) formula of a text, `tex`. */
export const shownOnPhone = (tex: string, nth: number) => nth < MAX_FORMULAS && formulaAllowed(tex)

/** The formulas of `text` that the student app shows as raw source instead of rendering. */
export const refusedFormulas = (text: string) =>
  mathSegments(text)
    .filter((g) => g.math)
    .filter((g, nth) => !shownOnPhone(g.s, nth))
    .map((g) => g.s)

/** Why a formula is refused, for teachers. */
export const FORMULA_RULE =
  'Rumus maksimal 300 karakter dan 30 rumus per teks, tanpa definisi makro (\\def, \\newcommand, ...), \\romannumeral, perintah ber-@, \\multicolumn, \\multirow, \\hdotsfor, tanda % tanpa \\ di depannya, atau pengulangan kolom *{n} di array.'
