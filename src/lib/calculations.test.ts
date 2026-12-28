import { describe, expect, it } from 'vitest'
import type { FeedingRecord } from '../types/feeding'
import {
  addDaysToKey,
  buildDailySeries,
  buildDistributionSeries,
  buildDurationSeries,
  buildWeeklySeries,
  calculateStats,
  durationMinutes,
  manilaDateKey,
  manilaHour,
  remainingOz,
  resolvePeriod,
  todayDateKey,
  weekStartKey,
} from './calculations'

function record(partial: Partial<FeedingRecord> & { id: string }): FeedingRecord {
  const preparedAt = partial.preparedAt ?? '2026-12-28T00:00:00.000Z'
  return {
    preparedAmount: 4,
    consumedAmount: 4,
    preparedAt,
    consumedAt: '2026-12-28T00:30:00.000Z',
    status: 'completed',
    createdAt: preparedAt,
    ...partial,
    type: partial.type ?? 'formula',
  }
}

const NOW = new Date('2026-12-28T04:00:00.000Z') // 2026-12-28 12:00 Manila

describe('Manila timezone helpers', () => {
  it('converts UTC instants to Manila date keys', () => {
    expect(manilaDateKey('2026-12-27T15:59:59.000Z')).toBe('2026-12-27')
    expect(manilaDateKey('2026-12-27T16:00:00.000Z')).toBe('2026-12-28')
    expect(todayDateKey(NOW)).toBe('2026-12-28')
  })

  it('returns Manila hours', () => {
    expect(manilaHour('2026-12-27T16:00:00.000Z')).toBe(0)
    expect(manilaHour('2026-12-28T04:30:00.000Z')).toBe(12)
  })

  it('adds days to date keys across month and year boundaries', () => {
    expect(addDaysToKey('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDaysToKey('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('finds the Monday of a week', () => {
    expect(weekStartKey('2026-12-28')).toBe('2026-12-28') // Monday
    expect(weekStartKey('2027-01-03')).toBe('2026-12-28') // Sunday
  })
})

describe('resolvePeriod', () => {
  it('resolves presets ending today', () => {
    expect(resolvePeriod({ preset: '7d' }, [], NOW)).toEqual({
      start: '2026-12-22',
      end: '2026-12-28',
      days: 7,
    })
    expect(resolvePeriod({ preset: '30d' }, [], NOW)?.days).toBe(30)
    expect(resolvePeriod({ preset: '90d' }, [], NOW)?.days).toBe(90)
  })

  it('resolves custom ranges inclusively', () => {
    expect(resolvePeriod({ preset: 'custom', start: '2026-12-01', end: '2026-12-10' }, [], NOW)).toEqual({
      start: '2026-12-01',
      end: '2026-12-10',
      days: 10,
    })
  })

  it('resolves all time from earliest completed consumption to today', () => {
    const records = [
      record({ id: 'a', consumedAt: '2026-12-20T02:00:00.000Z' }),
      record({ id: 'b', consumedAt: '2026-12-25T02:00:00.000Z' }),
    ]
    expect(resolvePeriod({ preset: 'all' }, records, NOW)).toEqual({
      start: '2026-12-20',
      end: '2026-12-28',
      days: 9,
    })
  })

  it('returns null for all time with no completed records', () => {
    expect(resolvePeriod({ preset: 'all' }, [], NOW)).toBeNull()
  })

  it('caps all time at today when future-dated records exist', () => {
    const records = [
      record({ id: 'a', consumedAt: '2026-12-20T02:00:00.000Z' }),
      record({
        id: 'future',
        preparedAt: '2027-01-05T00:00:00.000Z',
        consumedAt: '2027-01-05T00:30:00.000Z',
      }),
    ]
    expect(resolvePeriod({ preset: 'all' }, records, NOW)).toEqual({
      start: '2026-12-20',
      end: '2026-12-28',
      days: 9,
    })
    const futureOnly = [
      record({
        id: 'future',
        preparedAt: '2027-01-05T00:00:00.000Z',
        consumedAt: '2027-01-05T00:30:00.000Z',
      }),
    ]
    expect(resolvePeriod({ preset: 'all' }, futureOnly, NOW)).toBeNull()
  })
})

describe('calculateStats', () => {
  const records = [
    // Manila Dec 26 08:00, 4 oz
    record({ id: 'r1', preparedAt: '2026-12-25T23:50:00.000Z', consumedAt: '2026-12-26T00:00:00.000Z' }),
    // Manila Dec 27 23:50, 3 oz (straddles midnight in UTC only)
    record({ id: 'r2', preparedAt: '2026-12-27T15:00:00.000Z', consumedAt: '2026-12-27T15:50:00.000Z', consumedAmount: 3 }),
    // Manila Dec 28 00:30, 5 oz — today
    record({ id: 'r3', preparedAt: '2026-12-27T16:10:00.000Z', consumedAt: '2026-12-27T16:30:00.000Z', preparedAmount: 5, consumedAmount: 5 }),
    // Active — never counted
    record({ id: 'a1', status: 'active', consumedAmount: null, consumedAt: null, preparedAt: '2026-12-28T01:00:00.000Z' }),
  ]

  it('computes daily totals by Manila consumption date', () => {
    const period = resolvePeriod({ preset: 'custom', start: '2026-12-26', end: '2026-12-28' }, records, NOW)!
    const daily = buildDailySeries(records, period)
    expect(daily).toEqual([
      { date: '2026-12-26', formula: 4, breastmilk: 0 },
      { date: '2026-12-27', formula: 3, breastmilk: 0 },
      { date: '2026-12-28', formula: 5, breastmilk: 0 },
    ])
  })

  it('computes averages including empty days', () => {
    const stats = calculateStats(records, { preset: 'custom', start: '2026-12-25', end: '2026-12-28' }, NOW)
    expect(stats.total).toBe(12)
    expect(stats.days).toBe(4)
    expect(stats.dailyAverage).toBe(3)
    expect(stats.weeklyAverage).toBeCloseTo(12 / (4 / 7))
    expect(stats.sessionCount).toBe(3)
    expect(stats.averagePerFeeding).toBe(4)
    expect(stats.latestFeeding?.id).toBe('r3')
  })

  it('weekly average equals total for a 7-day period', () => {
    const stats = calculateStats(records, { preset: '7d' }, NOW)
    expect(stats.days).toBe(7)
    expect(stats.weeklyAverage).toBeCloseTo(stats.total)
  })

  it('keeps today cards fixed regardless of the period', () => {
    const stats = calculateStats(records, { preset: 'custom', start: '2026-12-26', end: '2026-12-26' }, NOW)
    expect(stats.total).toBe(4)
    expect(stats.todayTotal).toBe(5)
    expect(stats.todayCount).toBe(1)
  })

  it('handles empty data', () => {
    const stats = calculateStats([], { preset: '7d' }, NOW)
    expect(stats.total).toBe(0)
    expect(stats.dailyAverage).toBe(0)
    expect(stats.weeklyAverage).toBe(0)
    expect(stats.averagePerFeeding).toBe(0)
    expect(stats.latestFeeding).toBeNull()
    expect(stats.todayTotal).toBe(0)
    expect(stats.todayCount).toBe(0)
  })
})

describe('chart series', () => {
  const records = [
    record({ id: 'r1', preparedAt: '2026-12-27T23:40:00.000Z', consumedAt: '2026-12-28T00:00:00.000Z', consumedAmount: 4 }), // Manila Dec 28 08:00, 20 min
    record({ id: 'r2', preparedAt: '2026-12-28T01:00:00.000Z', consumedAt: '2026-12-28T01:30:00.000Z', consumedAmount: 2 }), // Manila Dec 28 09:30, 30 min
    record({ id: 'r3', preparedAt: '2026-12-26T23:00:00.000Z', consumedAt: '2026-12-27T00:30:00.000Z', consumedAmount: 3 }), // Manila Dec 27 08:30, 90 min
  ]
  const period = resolvePeriod({ preset: 'custom', start: '2026-12-27', end: '2026-12-28' }, records, NOW)!

  it('groups weekly totals by Monday-start weeks', () => {
    const weekly = buildWeeklySeries(records, period)
    expect(weekly).toEqual([
      { weekStart: '2026-12-21', formula: 3, breastmilk: 0 },
      { weekStart: '2026-12-28', formula: 6, breastmilk: 0 },
    ])
  })

  it('buckets feeding distribution into 3-hour blocks', () => {
    const dist = buildDistributionSeries(records, period)
    expect(dist).toHaveLength(8)
    expect(dist[2]).toMatchObject({ formula: 7, breastmilk: 0 }) // 06:00–09:00 holds 08:00 and 08:30
    expect(dist[3]).toMatchObject({ formula: 2, breastmilk: 0 }) // 09:00–12:00 holds 09:30
  })

  it('builds duration trend in minutes ordered by consumption time', () => {
    const trend = buildDurationSeries(records, period)
    expect(trend).toEqual([
      { id: 'r3', type: 'formula', consumedAt: '2026-12-27T00:30:00.000Z', minutes: 90 },
      { id: 'r1', type: 'formula', consumedAt: '2026-12-28T00:00:00.000Z', minutes: 20 },
      { id: 'r2', type: 'formula', consumedAt: '2026-12-28T01:30:00.000Z', minutes: 30 },
    ])
  })

  it('splits daily, weekly and duration series by feeding type', () => {
    const mixed = [
      record({ id: 'f1', preparedAt: '2026-12-27T16:00:00.000Z', consumedAt: '2026-12-27T16:30:00.000Z', consumedAmount: 4 }),
      record({
        id: 'b1',
        type: 'breastmilk',
        preparedAmount: null,
        preparedAt: '2026-12-27T17:00:00.000Z',
        consumedAt: '2026-12-27T17:20:00.000Z',
        consumedAmount: 3,
      }),
    ]
    const resolved = resolvePeriod({ preset: 'custom', start: '2026-12-28', end: '2026-12-28' }, mixed, NOW)!
    expect(buildDailySeries(mixed, resolved)).toEqual([
      { date: '2026-12-28', formula: 4, breastmilk: 3 },
    ])
    expect(buildWeeklySeries(mixed, resolved)).toEqual([
      { weekStart: '2026-12-28', formula: 4, breastmilk: 3 },
    ])
    expect(buildDistributionSeries(mixed, resolved)[0]).toMatchObject({ label: '00–03', formula: 4, breastmilk: 3 })
    expect(buildDurationSeries(mixed, resolved)).toEqual([
      { id: 'f1', type: 'formula', consumedAt: '2026-12-27T16:30:00.000Z', minutes: 30 },
      { id: 'b1', type: 'breastmilk', consumedAt: '2026-12-27T17:20:00.000Z', minutes: 20 },
    ])
  })
})

describe('breastmilk stats', () => {
  const mixed = [
    record({ id: 'f1', preparedAt: '2026-12-27T16:00:00.000Z', consumedAt: '2026-12-27T16:30:00.000Z', consumedAmount: 4 }),
    record({
      id: 'b1',
      type: 'breastmilk',
      preparedAmount: null,
      preparedAt: '2026-12-27T17:00:00.000Z',
      consumedAt: '2026-12-27T17:20:00.000Z',
      consumedAmount: 3,
    }),
    // Pending breastmilk is excluded from stats
    record({
      id: 'b2',
      type: 'breastmilk',
      preparedAmount: null,
      preparedAt: '2026-12-28T01:00:00.000Z',
      consumedAt: '2026-12-28T01:15:00.000Z',
      consumedAmount: null,
      status: 'pending',
    }),
  ]

  it('combines both types and reports splits', () => {
    const stats = calculateStats(mixed, { preset: '7d' }, NOW)
    expect(stats.total).toBe(7)
    expect(stats.formulaTotal).toBe(4)
    expect(stats.breastmilkTotal).toBe(3)
    expect(stats.sessionCount).toBe(2)
    expect(stats.formulaSessions).toBe(1)
    expect(stats.breastmilkSessions).toBe(1)
    expect(stats.averagePerFeeding).toBe(3.5)
    expect(stats.todayTotal).toBe(7)
    expect(stats.todayFormulaTotal).toBe(4)
    expect(stats.todayBreastmilkTotal).toBe(3)
    expect(stats.todayCount).toBe(2)
    expect(stats.todayFormulaCount).toBe(1)
    expect(stats.todayBreastmilkCount).toBe(1)
    expect(stats.latestFeeding?.id).toBe('b1')
    expect(stats.latestFeeding?.type).toBe('breastmilk')
  })

  it('returns null remaining for breastmilk and a number for formula', () => {
    expect(remainingOz(mixed[0])).toBe(0)
    expect(remainingOz(mixed[1])).toBeNull()
  })
})

describe('record helpers', () => {
  it('computes remaining milk', () => {
    expect(remainingOz(record({ id: 'x', preparedAmount: 5, consumedAmount: 3.25 }))).toBe(1.75)
  })

  it('computes elapsed duration for active and fixed duration for completed records', () => {
    const active = record({
      id: 'a',
      status: 'active',
      consumedAt: null,
      consumedAmount: null,
      preparedAt: '2026-12-28T03:30:00.000Z',
    })
    expect(durationMinutes(active, NOW)).toBe(30)
    const done = record({
      id: 'd',
      preparedAt: '2026-12-27T16:00:00.000Z',
      consumedAt: '2026-12-27T16:45:00.000Z',
    })
    expect(durationMinutes(done, NOW)).toBe(45)
  })
})
