import { describe, expect, it } from 'vitest'
import { isViolationCategory } from './CategoryBadge'

describe('isViolationCategory', () => {
  it('matchesBackendWhitelistAndTreatsUnknownAsInfo', () => {
    for (const c of ['APP_EXIT', 'SPLIT_SCREEN', 'FLOATING_PIP', 'NOTIFICATION_PANEL', 'COPY_PASTE']) {
      expect(isViolationCategory(c)).toBe(true)
    }
    for (const c of ['INCOMING_CALL', 'ROTATION', 'NETWORK_LOST', 'LOW_BATTERY', 'CLOCK_UNVERIFIED', 'SOMETHING_NEW']) {
      expect(isViolationCategory(c)).toBe(false)
    }
  })
})
