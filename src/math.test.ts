import { describe, expect, it } from 'vitest'
import { mathSegments } from './math'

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
