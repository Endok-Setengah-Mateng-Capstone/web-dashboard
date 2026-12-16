import { afterEach, describe, expect, it, vi } from 'vitest'
import { copyText } from './clipboard'

function setEnv(secure: boolean, clipboard: unknown, exec?: () => boolean) {
  Object.defineProperty(window, 'isSecureContext', { value: secure, configurable: true })
  Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true })
  const execCommand = vi.fn(exec ?? (() => true))
  Object.defineProperty(document, 'execCommand', { value: execCommand, configurable: true })
  return execCommand
}

afterEach(() => vi.restoreAllMocks())

describe('copyText', () => {
  it('secureContextUsesClipboardApi', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    const exec = setEnv(true, { writeText })
    expect(await copyText('ABC123')).toBe(true)
    expect(writeText).toHaveBeenCalledWith('ABC123')
    expect(exec).not.toHaveBeenCalled()
  })

  it('insecureContextUsesExecCommand', async () => {
    let copied = ''
    const exec = setEnv(false, undefined, () => {
      copied = (document.activeElement as HTMLTextAreaElement).value
      return true
    })
    expect(await copyText('ABC123')).toBe(true)
    expect(exec).toHaveBeenCalledWith('copy')
    expect(copied).toBe('ABC123')
    expect(document.querySelector('textarea')).toBeNull()
  })

  it('clipboardRejectionFallsBackToExecCommand', async () => {
    const exec = setEnv(true, { writeText: vi.fn().mockRejectedValue(new Error('denied')) })
    expect(await copyText('ABC123')).toBe(true)
    expect(exec).toHaveBeenCalledWith('copy')
  })

  it('bothFailReturnsFalse', async () => {
    setEnv(false, undefined, () => false)
    expect(await copyText('ABC123')).toBe(false)
    setEnv(false, undefined, () => { throw new Error('nope') })
    expect(await copyText('ABC123')).toBe(false)
    expect(document.querySelector('textarea')).toBeNull()
  })

  it('restoresFocusAfterFallback', async () => {
    setEnv(false, undefined)
    const btn = document.createElement('button')
    document.body.appendChild(btn)
    btn.focus()
    await copyText('ABC123')
    expect(document.activeElement).toBe(btn)
    btn.remove()
  })
})
