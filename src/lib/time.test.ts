import { describe, expect, it } from 'vitest'
import { formatDateKey, formatElapsed, formatManilaDateTime, formatManilaTime } from './time'

describe('time formatting', () => {
  it('formats elapsed time as HH:MM:SS including long durations', () => {
    expect(formatElapsed(0)).toBe('00:00:00')
    expect(formatElapsed(1000)).toBe('00:00:01')
    expect(formatElapsed(3_723_000)).toBe('01:02:03')
    expect(formatElapsed(100 * 3_600_000)).toBe('100:00:00')
    expect(formatElapsed(-5000)).toBe('00:00:00')
  })

  it('formats instants in Asia/Manila regardless of runtime timezone', () => {
    expect(formatManilaTime('2026-12-27T16:30:00.000Z')).toBe('12:30 AM')
    expect(formatManilaDateTime('2026-12-27T16:30:00.000Z')).toBe('Dec 28, 2026, 12:30 AM')
  })

  it('formats date keys', () => {
    expect(formatDateKey('2026-12-28')).toBe('Mon, Dec 28, 2026')
  })
})
