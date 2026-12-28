import { describe, expect, it } from 'vitest'
import { parseFeedingRecord } from './validation'

const active = {
  id: 'a1',
  type: 'formula',
  preparedAmount: 4.5,
  consumedAmount: null,
  preparedAt: '2026-12-28T01:00:00.000Z',
  consumedAt: null,
  status: 'active',
  createdAt: '2026-12-28T01:00:00.000Z',
}

const completed = {
  id: 'c1',
  type: 'formula',
  preparedAmount: 4,
  consumedAmount: 3.5,
  preparedAt: '2026-12-28T01:00:00.000Z',
  consumedAt: '2026-12-28T01:30:00.000Z',
  status: 'completed',
  createdAt: '2026-12-28T01:00:00.000Z',
  updatedAt: '2026-12-28T01:31:00.000Z',
}

describe('parseFeedingRecord', () => {
  it('accepts a valid active record with fractional oz', () => {
    expect(parseFeedingRecord(active)).toEqual(active)
  })

  it('accepts a valid completed record', () => {
    expect(parseFeedingRecord(completed)).toEqual(completed)
  })

  it('normalizes offset timestamps to canonical UTC ISO strings', () => {
    const parsed = parseFeedingRecord({
      ...completed,
      preparedAt: '2026-12-28T09:00:00+08:00',
      consumedAt: '2026-12-28T09:30:00+08:00',
      createdAt: '2026-12-28T09:00:00+08:00',
    })
    expect(parsed?.preparedAt).toBe('2026-12-28T01:00:00.000Z')
    expect(parsed?.consumedAt).toBe('2026-12-28T01:30:00.000Z')
    expect(parsed?.createdAt).toBe('2026-12-28T01:00:00.000Z')
  })

  it('rejects non-objects', () => {
    expect(parseFeedingRecord(null)).toBeNull()
    expect(parseFeedingRecord('x')).toBeNull()
  })

  it('rejects non-positive or non-finite prepared amounts', () => {
    for (const amount of [0, -1, Number.NaN, Infinity, '4']) {
      expect(parseFeedingRecord({ ...active, preparedAmount: amount })).toBeNull()
    }
  })

  it('rejects active records with consumption data', () => {
    expect(parseFeedingRecord({ ...active, consumedAmount: 2 })).toBeNull()
    expect(parseFeedingRecord({ ...active, consumedAt: active.preparedAt })).toBeNull()
  })

  it('rejects completed records without consumption data', () => {
    expect(parseFeedingRecord({ ...completed, consumedAt: null })).toBeNull()
    expect(parseFeedingRecord({ ...completed, consumedAmount: null })).toBeNull()
  })

  it('rejects consumed amounts outside 0..prepared', () => {
    expect(parseFeedingRecord({ ...completed, consumedAmount: -0.1 })).toBeNull()
    expect(parseFeedingRecord({ ...completed, consumedAmount: 4.1 })).toBeNull()
  })

  it('allows consumed amounts of 0 and equal to prepared', () => {
    expect(parseFeedingRecord({ ...completed, consumedAmount: 0 })).not.toBeNull()
    expect(parseFeedingRecord({ ...completed, consumedAmount: 4 })).not.toBeNull()
  })

  it('rejects consumption before preparation', () => {
    expect(
      parseFeedingRecord({ ...completed, consumedAt: '2026-12-28T00:59:00.000Z' }),
    ).toBeNull()
  })

  it('rejects invalid dates and statuses', () => {
    expect(parseFeedingRecord({ ...completed, preparedAt: 'nope' })).toBeNull()
    expect(parseFeedingRecord({ ...completed, createdAt: 'nope' })).toBeNull()
    expect(parseFeedingRecord({ ...completed, updatedAt: 'nope' })).toBeNull()
    expect(parseFeedingRecord({ ...completed, status: 'done' })).toBeNull()
  })

  it('defaults records without a type to formula', () => {
    const { type: _type, ...legacy } = completed
    expect(parseFeedingRecord(legacy)?.type).toBe('formula')
  })

  it('rejects pending formula records', () => {
    expect(parseFeedingRecord({ ...completed, status: 'pending', consumedAmount: null })).toBeNull()
  })
})

describe('parseFeedingRecord for breastmilk', () => {
  const bmActive = {
    id: 'b1',
    type: 'breastmilk',
    preparedAmount: null,
    consumedAmount: null,
    preparedAt: '2026-12-28T01:00:00.000Z',
    consumedAt: null,
    status: 'active',
    createdAt: '2026-12-28T01:00:00.000Z',
  }
  const bmPending = {
    ...bmActive,
    consumedAt: '2026-12-28T01:15:00.000Z',
    status: 'pending',
  }
  const bmCompleted = {
    ...bmPending,
    status: 'completed',
    consumedAmount: 3.5,
  }

  it('accepts active, pending and completed breastmilk records', () => {
    expect(parseFeedingRecord(bmActive)).toEqual(bmActive)
    expect(parseFeedingRecord(bmPending)).toEqual(bmPending)
    expect(parseFeedingRecord(bmCompleted)).toEqual(bmCompleted)
    expect(parseFeedingRecord({ ...bmCompleted, consumedAmount: 0 })).not.toBeNull()
  })

  it('rejects breastmilk records with a prepared amount', () => {
    expect(parseFeedingRecord({ ...bmActive, preparedAmount: 4 })).toBeNull()
  })

  it('rejects invalid breastmilk consumption states', () => {
    expect(parseFeedingRecord({ ...bmPending, consumedAmount: 2 })).toBeNull()
    expect(parseFeedingRecord({ ...bmCompleted, consumedAmount: -1 })).toBeNull()
    expect(parseFeedingRecord({ ...bmCompleted, consumedAt: null })).toBeNull()
    expect(parseFeedingRecord({ ...bmCompleted, consumedAt: '2026-12-28T00:59:00.000Z' })).toBeNull()
    expect(parseFeedingRecord({ ...bmActive, consumedAt: bmPending.consumedAt })).toBeNull()
  })
})
