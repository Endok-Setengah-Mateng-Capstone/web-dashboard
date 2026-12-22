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
