import { afterEach, describe, expect, it, vi } from 'vitest'
import { genPassword } from './password'

afterEach(() => vi.restoreAllMocks())

describe('genPassword', () => {
  it('genPasswordUsesCryptoAndNoAmbiguousChars', () => {
    const rnd = vi.spyOn(crypto, 'getRandomValues')
    const math = vi.spyOn(Math, 'random')
    for (let i = 0; i < 1000; i++) {
      const p = genPassword()
      expect(p).toHaveLength(10)
      expect(p).toMatch(/^[A-HJKMNP-Za-hjkmnp-z2-9]+$/)
    }
    expect(rnd).toHaveBeenCalled()
    expect(math).not.toHaveBeenCalled()
  })

  it('respectsLength', () => {
    expect(genPassword(16)).toHaveLength(16)
  })
})
