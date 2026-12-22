import { render } from '@testing-library/react'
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
