import { describe, expect, it } from 'vitest'
import { formatDe, todayIso } from './date'

describe('date', () => {
  it('todayIso uses local date', () => {
    expect(todayIso(new Date(2026, 10, 28, 23, 30))).toBe('2026-11-28')
  })
  it('formatDe formats dd.mm.yyyy', () => {
    expect(formatDe('2026-11-05')).toBe('05.11.2026')
  })
})
