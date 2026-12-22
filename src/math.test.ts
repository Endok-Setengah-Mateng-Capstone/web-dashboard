import { describe, expect, it } from 'vitest'
import { formulaAllowed, joinSegments, mathSegments, refusedFormulas } from './math'

// Same vectors as the Android MathText tests: keep both in step.
const T = (s: string) => ({ math: false, s })
const M = (s: string) => ({ math: true, s })

describe('mathSegments', () => {
  it.each([
    ['Tanpa rumus', [T('Tanpa rumus')]],
    ['Luas $\\frac{1}{2}at$ cm', [T('Luas '), M('\\frac{1}{2}at'), T(' cm')]],
    ['Harga \\$5', [T('Harga $5')]],
    ['a $b', [T('a $b')]],
    ['$$', [T('$$')]],
    ['$x^2$$y$', [M('x^2'), M('y')]],
    ['$a\\$b$', [M('a\\$b')]],
    ['', []],
  ])('%j', (text, want) => {
    expect(mathSegments(text)).toEqual(want)
  })
})

describe('formulaAllowed', () => {
  // Same rule as the Android app (MathText.kt formulaAllowed)
  it('acceptsOrdinaryMathAndRejectsMacrosAndLongFormulas', () => {
    for (const ok of ['\\frac{1}{2} + \\sqrt{x}', '2*3', 'a * -1', 'x^{*}', '\\begin{array}{cc}1&2\\end{array}', '50\\%']) {
      expect(formulaAllowed(ok)).toBe(true)
    }
    for (const bad of ['\\def\\a{x}', '\\newcommand{\\b}{x}', '\\let\\a\\b', '\\jlmText{x}', '\\DeclareMathOperator{\\f}{f}', '\\romannumeral 5000', '\\begin{array}{*{1000}{c}}x\\end{array}', '\\begin{array}{*{+1000}{c}}x\\end{array}', '\\begin{array}{*9{*9{c}}}x\\end{array}', '\\begin {tabular}{*{99}{l}}x\\end{tabular}', '\\makeatletter\\array@@env{*{1000}{c}}{x}', '\\makeatletter\\array@env{*{1000}{c}}{x}', '\\@x', '\\begin{array}{*%\n{1000}{c}}x\\end{array}', '\\begin%\n{array}{*{1000}{c}}x\\end{array}', '\\multicolumn{1000}{c}{x}', '\\hdotsfor{1000}', '\\multirow{1000}{*}{x}', '\\begin{array}{c}a\\\\%\n\\end{array}', 'x'.repeat(301)]) {
      expect(formulaAllowed(bad)).toBe(false)
    }
    expect(formulaAllowed('\\left(x\\right)')).toBe(true)
  })
})

describe('refusedFormulas', () => {
  // Formulas the phone shows as raw source: refused ones and every one past the 30th in a text
  it('listsRefusedAndOverCapFormulas', () => {
    expect(refusedFormulas('Luas $\\frac{1}{2}$ cm')).toEqual([])
    expect(refusedFormulas('a $\\def\\x{1}$ b $y$')).toEqual(['\\def\\x{1}'])
    expect(refusedFormulas(Array.from({ length: 31 }, (_, i) => `$x_{${i}}$`).join(' '))).toEqual(['x_{30}'])
  })
})

describe('joinSegments', () => {
  // Inverse of mathSegments: what the visual editor stores
  it.each([
    'Tanpa rumus', 'Luas $\\frac{1}{2}at$ cm', 'Harga \\$5', 'a $b', '$$', '$x^2$$y$', '$a\\$b$', '',
  ])('roundTrips %j', (text) => {
    const segs = mathSegments(text)
    expect(mathSegments(joinSegments(segs))).toEqual(segs)
  })

  it('escapesDollarInProseSoItNeverStartsAFormula', () => {
    expect(joinSegments([T('Rp $5 dan $6')])).toBe('Rp \\$5 dan \\$6')
    expect(mathSegments(joinSegments([T('Rp $5 dan $6')]))).toEqual([T('Rp $5 dan $6')])
  })

  it('keepsFormulaAfterProseEndingInBackslash', () => {
    expect(mathSegments(joinSegments([T('a\\'), M('x')]))).toEqual([T('a\\ '), M('x')])
  })

  it('dropsEmptyFormulas', () => {
    expect(joinSegments([T('a'), M(''), T('b')])).toBe('ab')
  })
})
