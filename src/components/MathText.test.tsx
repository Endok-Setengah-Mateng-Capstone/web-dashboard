import { render } from '@testing-library/react'
import katex from 'katex'
import { describe, expect, it } from 'vitest'
import MathText from './MathText'

describe('MathText', () => {
  it('rendersFormulaWithKatexAndKeepsPlainText', () => {
    const { container } = render(<MathText text={'Luas $\\frac{1}{2}at$ cm'} />)
    expect(container.querySelector('.katex')).not.toBeNull()
    expect(container.textContent).toContain('Luas ')
    expect(container.textContent).toContain(' cm')
  })

  it('plainTextHasNoKatex', () => {
    const { container } = render(<MathText text="Ibu kota $ negara" />)
    expect(container.querySelector('.katex')).toBeNull()
    expect(container.textContent).toBe('Ibu kota $ negara')
  })

  it('brokenFormulaIsMarkedNotThrown', () => {
    const { container } = render(<MathText text={'$\\frac{1}{$'} />)
    expect(container.querySelector('.katex-error')).not.toBeNull()
  })

  it('doesNotRenderHtmlFromText', () => {
    const { container } = render(<MathText text={'<img src=x onerror=alert(1)> $\\href{javascript:alert(1)}{x}$'} />)
    expect(container.querySelector('img')).toBeNull()
    expect(container.querySelector('a')).toBeNull()
  })

  it('formulaThePhoneRefusesIsShownRawAndFlagged', () => {
    const { container } = render(<MathText text={'a $\\def\\x{1}\\x$'} />)
    expect(container.querySelector('.katex')).toBeNull()
    const flagged = container.querySelector('[title]')
    expect(flagged?.textContent).toBe('$\\def\\x{1}\\x$')
    expect(flagged?.getAttribute('title')).toContain('tidak akan tampil di HP')
  })
})

describe('formula pad output', () => {
  // What MathLive writes for the pad's keys and common typing (captured in a browser);
  // the Android test everyEditorKeyRenders checks the same strings on the phone.
  it.each([
    '\\frac23', '\\sqrt23', '\\sqrt[3]{2}3', '2^23', '2_3', '\\left(2\\right)3', '2\\pi3', '2\\times3', '2\\div3', '2\\pm3',
    '2\\le3', '2\\ge3', '2\\ne3', '2^{\\circ}3', '\\int_0^1xdx', '\\sum_{i=1}^{n}', '2\\cdot3', '45\\%', '\\sin\\left(30\\right)',
    '\\mathrm{e}', '\\infty', '\\left\\lbrack x\\right\\rbrack', '\\left|x\\right|', '\\left\\lbrace1,2\\right\\rbrace',
    '\\log_{\\left(x\\right)}', 'a\\to b', '1,2,\\ldots', 'f^{\\prime}\\left(x\\right)', '\\frac{x}{y+1}', '\\sin^2x',
    '\\left\\lbrack0,1\\right)', 'x=-b\\pm\\sqrt{\\left(b^2-4ac\\right)}', 'n!', 'a_{n}', '\\theta', '\\alpha',
  ])('%s renders in KaTeX', (tex) => {
    expect(() => katex.renderToString(tex, { throwOnError: true })).not.toThrow()
  })
})
