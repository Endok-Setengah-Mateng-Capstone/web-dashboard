import katex from 'katex'
import 'katex/dist/katex.min.css'
import { useLayoutEffect, useRef, type MutableRefObject } from 'react'
import { formulaAllowed, joinSegments, mathSegments, type Segment } from '../math'

/** Opens the formula pad on `tex`; `save` gets the new formula, `remove` (if given) deletes it. */
export type OpenPad = (tex: string, save: (tex: string) => void, remove?: () => void) => void

/** Handle the page keeps for the field that was focused last: where toolbar formulas go. */
export interface MathField {
  insert: (tex: string) => void
}

const ZWSP = '\u200B' // gives the caret a place after a formula at the end of a line

/** A formula block: rendered by KaTeX into its own DOM, never from an HTML string. */
function chip(tex: string) {
  const span = document.createElement('span')
  span.contentEditable = 'false'
  span.dataset.tex = tex
  span.className = 'math-chip'
  span.setAttribute('role', 'button')
  span.tabIndex = 0
  span.setAttribute('aria-label', `Rumus ${tex}, tekan untuk mengubah`)
  if (formulaAllowed(tex)) katex.render(tex, span, { throwOnError: false, trust: false })
  else {
    span.textContent = `$${tex}$`
    span.classList.add('text-bad')
  }
  return span
}

const blank = (n: Node | null) => n?.nodeType === Node.TEXT_NODE && (n.textContent ?? '').replaceAll(ZWSP, '') === ''

/** The formula block right before (or after) a collapsed caret, skipping the invisible caret helpers. */
function chipBeside(el: HTMLElement, back: boolean): HTMLElement | null {
  const sel = window.getSelection()
  if (!sel?.rangeCount || !sel.isCollapsed || !el.contains(sel.anchorNode)) return null
  const node = sel.anchorNode!
  const off = sel.anchorOffset
  let sib: Node | null
  if (node.nodeType === Node.TEXT_NODE) {
    const t = node.textContent ?? ''
    if ((back ? t.slice(0, off) : t.slice(off)).replaceAll(ZWSP, '') !== '') return null
    sib = back ? node.previousSibling : node.nextSibling
  } else {
    sib = node.childNodes[back ? off - 1 : off] ?? null
  }
  while (blank(sib)) sib = back ? sib!.previousSibling : sib!.nextSibling
  return sib instanceof HTMLElement && sib.classList.contains('math-chip') ? sib : null
}

function nodesFor(text: string, multiline: boolean): Node[] {
  return mathSegments(multiline ? text : text.replace(/\r?\n/g, ' ')).flatMap((g) =>
    g.math ? [chip(g.s), document.createTextNode(ZWSP)] : [document.createTextNode(g.s)],
  )
}

/** Reads the field back into `$...$` text. Browsers add <br>/<div> for line breaks and &nbsp; for spaces. */
function serialize(el: HTMLElement): string {
  const segs: Segment[] = []
  const text = (s: string) => {
    const last = segs[segs.length - 1]
    if (last && !last.math) last.s += s
    else segs.push({ math: false, s })
  }
  const walk = (n: Node, first: boolean) => {
    if (n.nodeType === Node.TEXT_NODE) text((n.textContent ?? '').replaceAll(ZWSP, '').replaceAll('\u00A0', ' '))
    else if (n instanceof HTMLElement && n.dataset.tex !== undefined) segs.push({ math: true, s: n.dataset.tex })
    else if (n instanceof HTMLBRElement) text('\n')
    else {
      if (!first && /^(DIV|P)$/.test(n.nodeName)) text('\n')
      n.childNodes.forEach((c, i) => walk(c, i === 0 && first))
    }
  }
  el.childNodes.forEach((c, i) => walk(c, i === 0))
  // a lone trailing <br> is the browser keeping an empty last line visible, not content
  if (segs.length) {
    const last = segs[segs.length - 1]
    if (!last.math) last.s = last.s.replace(/\n$/, '')
  }
  return joinSegments(segs.filter((g) => g.math || g.s))
}

/**
 * Text field that shows formulas as rendered blocks (√x, fractions) among the text and stores
 * `$...$` text. Uncontrolled: the DOM is built from `value` on mount and when `value` changes from
 * outside; typing only reports the new text, so the caret never jumps. Formulas are created and
 * edited in the formula pad (`openPad`); pasted text arrives as plain text.
 */
export default function MathInput({
  label, value, onChange, openPad, onActivate, handle, multiline = false,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  openPad: OpenPad
  onActivate: (f: MathField) => void
  handle?: MutableRefObject<MathField | null> // always points at this field, focused or not
  multiline?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const shown = useRef<string | null>(null) // the text the DOM currently holds
  const range = useRef<Range | null>(null) // caret kept while the pad has focus

  const emit = () => {
    const el = ref.current!
    shown.current = serialize(el)
    el.dataset.empty = String(shown.current === '')
    onChange(shown.current)
  }

  useLayoutEffect(() => {
    const el = ref.current!
    if (value === shown.current) return
    el.replaceChildren(...nodesFor(value, multiline))
    shown.current = value
    el.dataset.empty = String(value === '')
  }, [value, multiline])

  const saveRange = () => {
    const sel = window.getSelection()
    if (sel?.rangeCount && ref.current!.contains(sel.getRangeAt(0).commonAncestorContainer)) range.current = sel.getRangeAt(0).cloneRange()
  }

  /** Inserts nodes at the kept caret (or the end) and puts the caret after them. */
  const insertNodes = (nodes: Node[]) => {
    const el = ref.current!
    let r = range.current
    if (!r || !el.contains(r.commonAncestorContainer)) {
      r = document.createRange()
      r.selectNodeContents(el)
      r.collapse(false)
    }
    r.deleteContents()
    const last = nodes[nodes.length - 1]
    for (const n of nodes.reverse()) r.insertNode(n)
    if (last) {
      el.focus()
      r = document.createRange()
      r.setStartAfter(last)
      r.collapse(true)
      const sel = window.getSelection()
      sel?.removeAllRanges()
      sel?.addRange(r)
      range.current = r.cloneRange()
    }
    emit()
  }

  const field: MathField = { insert: (tex) => insertNodes([chip(tex), document.createTextNode(ZWSP)]) }
  if (handle) handle.current = field

  function editChip(target: HTMLElement) {
    const old = target.closest<HTMLElement>('.math-chip')
    if (!old || !ref.current!.contains(old)) return false
    onActivate(field)
    openPad(
      old.dataset.tex ?? '',
      (tex) => {
        old.replaceWith(chip(tex))
        emit()
      },
      () => {
        old.remove()
        emit()
      },
    )
    return true
  }

  return (
    <div
      ref={ref}
      role="textbox"
      aria-label={label}
      aria-multiline={multiline || undefined}
      contentEditable
      spellCheck={false}
      suppressContentEditableWarning
      data-placeholder={multiline ? '' : label}
      className={`field math-input ${multiline ? 'min-h-24 whitespace-pre-wrap' : 'mt-0 whitespace-nowrap overflow-x-auto'}`}
      onFocus={() => onActivate(field)}
      onKeyUp={saveRange}
      onMouseUp={saveRange}
      onBlur={saveRange}
      onInput={emit}
      onClick={(e) => editChip(e.target as HTMLElement)}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && editChip(e.target as HTMLElement)) e.preventDefault()
        else if (e.key === 'Backspace' || e.key === 'Delete') {
          // one key press removes a whole formula, not first the invisible caret helper beside it
          const c = chipBeside(ref.current!, e.key === 'Backspace')
          if (c) {
            e.preventDefault()
            c.remove()
            emit()
          }
        } else if (e.key === 'Enter') {
          e.preventDefault()
          if (multiline) {
            saveRange()
            insertNodes([document.createTextNode('\n'), document.createTextNode(ZWSP)])
          }
        }
      }}
      onPaste={(e) => {
        // plain text only: formatting and HTML from Word or a web page never enter the field
        e.preventDefault()
        saveRange()
        insertNodes(nodesFor(e.clipboardData.getData('text/plain'), multiline))
      }}
      onDrop={(e) => e.preventDefault()}
    />
  )
}
