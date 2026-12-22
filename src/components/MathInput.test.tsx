import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import MathInput from './MathInput'

function Harness({ initial = '', multiline = false, onText }: { initial?: string; multiline?: boolean; onText: (v: string) => void }) {
  const [v, setV] = useState(initial)
  return <MathInput label="Kolom" value={v} multiline={multiline} openPad={vi.fn()} onActivate={vi.fn()} onChange={(x) => { setV(x); onText(x) }} />
}

/** The field's text outside formula blocks (KaTeX keeps the LaTeX inside them for screen readers). */
export const proseOf = (el: HTMLElement) => {
  const c = el.cloneNode(true) as HTMLElement
  c.querySelectorAll('.math-chip').forEach((m) => m.remove())
  return (c.textContent ?? '').replaceAll('\u200B', '')
}

const paste = (el: HTMLElement, text: string) => fireEvent.paste(el, { clipboardData: { getData: () => text } })

describe('MathInput', () => {
  it('showsFormulasAsRenderedBlocksNotLatex', () => {
    render(<Harness initial={'Luas $\\frac{1}{2}at$ cm'} onText={vi.fn()} />)
    const el = screen.getByRole('textbox', { name: 'Kolom' })
    expect(el.querySelector('.math-chip .katex')).not.toBeNull()
    expect(proseOf(el)).toBe('Luas  cm')
  })

  it('dollarTypedInProseStaysLiteral', async () => {
    const onText = vi.fn()
    render(<Harness onText={onText} />)
    await userEvent.type(screen.getByRole('textbox'), 'Rp $5 dan $6')
    expect(onText).toHaveBeenLastCalledWith('Rp \\$5 dan \\$6')
  })

  it('pasteKeepsPlainTextAndTurnsFormulasIntoBlocks', () => {
    const onText = vi.fn()
    render(<Harness multiline onText={onText} />)
    const el = screen.getByRole('textbox')
    paste(el, 'Baris satu\n<b>tebal</b> $x^{2}$')
    expect(el.querySelector('b')).toBeNull()
    expect(el.querySelectorAll('.math-chip').length).toBe(1)
    expect(onText).toHaveBeenLastCalledWith('Baris satu\n<b>tebal</b> $x^{2}$')
  })

  it('singleLineFieldTurnsPastedLineBreaksIntoSpacesAndIgnoresEnter', async () => {
    const onText = vi.fn()
    render(<Harness onText={onText} />)
    const el = screen.getByRole('textbox')
    paste(el, 'a\nb')
    expect(onText).toHaveBeenLastCalledWith('a b')
    await userEvent.type(el, '{Enter}')
    expect(onText).toHaveBeenLastCalledWith('a b')
  })

  it('multilineEnterAddsALineBreak', async () => {
    const onText = vi.fn()
    render(<Harness multiline onText={onText} />)
    const el = screen.getByRole('textbox')
    await userEvent.type(el, 'a{Enter}b')
    expect(onText).toHaveBeenLastCalledWith('a\nb')
  })

  it('oneBackspaceRightAfterAFormulaDeletesIt', () => {
    const onText = vi.fn()
    render(<Harness initial={'a $x^{2}$'} onText={onText} />)
    const el = screen.getByRole('textbox')
    const r = document.createRange()
    r.selectNodeContents(el)
    r.collapse(false) // caret at the very end, after the formula and its caret helper
    getSelection()!.removeAllRanges()
    getSelection()!.addRange(r)
    fireEvent.keyDown(el, { key: 'Backspace' })
    expect(el.querySelector('.math-chip')).toBeNull()
    expect(onText).toHaveBeenLastCalledWith('a ')
  })

  it('deleteRightBeforeAFormulaDeletesIt', () => {
    const onText = vi.fn()
    render(<Harness initial={'a $x$ b'} onText={onText} />)
    const el = screen.getByRole('textbox')
    const r = document.createRange()
    r.setStart(el.firstChild!, 2) // after "a "
    getSelection()!.removeAllRanges()
    getSelection()!.addRange(r)
    fireEvent.keyDown(el, { key: 'Delete' })
    expect(onText).toHaveBeenLastCalledWith('a  b')
  })

  it('formulaThePhoneRefusesIsShownRawInRed', () => {
    render(<Harness initial={'$\\def\\a{1}$'} onText={vi.fn()} />)
    const c = screen.getByRole('textbox').querySelector('.math-chip')!
    expect(c.classList.contains('text-bad')).toBe(true)
    expect(c.textContent).toBe('$\\def\\a{1}$')
  })
})
