import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../lib/db'
import { refreshRecords } from '../../lib/recordStore'
import type { FeedingRecord } from '../../types/feeding'
import { Statistics } from './Statistics'

const NOW = new Date('2026-12-28T04:00:00.000Z') // Dec 28, 12:00 Manila

const records: FeedingRecord[] = [
  {
    id: 'r1',
    preparedAmount: 5,
    consumedAmount: 5,
    preparedAt: '2026-12-27T16:10:00.000Z',
    consumedAt: '2026-12-27T16:30:00.000Z', // today, Dec 28 00:30 Manila
    status: 'completed',
    createdAt: '2026-12-27T16:10:00.000Z',
  },
  {
    id: 'r2',
    preparedAmount: 4,
    consumedAmount: 3,
    preparedAt: '2026-12-26T01:00:00.000Z',
    consumedAt: '2026-12-26T02:00:00.000Z', // Dec 26 10:00 Manila
    status: 'completed',
    createdAt: '2026-12-26T01:00:00.000Z',
  },
  {
    id: 'a1',
    preparedAmount: 2,
    consumedAmount: null,
    preparedAt: '2026-12-28T03:00:00.000Z',
    consumedAt: null,
    status: 'active',
    createdAt: '2026-12-28T03:00:00.000Z',
  },
]

function cardValue(label: string): string {
  const card = screen.getByText(label).parentElement!
  return card.querySelectorAll('p')[1].textContent ?? ''
}

describe('Statistics', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    await db.records.clear()
    await db.records.bulkPut(records)
    await refreshRecords()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('matches calculations for the 7-day period', async () => {
    render(<Statistics period={{ preset: '7d' }} />)
    await waitFor(() => expect(screen.getByText("Today's total")).toBeInTheDocument())
    expect(cardValue("Today's total")).toBe('5 oz')
    expect(cardValue('Daily average')).toBe('1.14 oz/day') // 8 / 7
    expect(cardValue('Weekly average')).toBe('8 oz/week') // 8 / (7/7)
    expect(cardValue('Average per feeding')).toBe('4 oz') // 8 / 2
    expect(cardValue("Today's completed sessions")).toBe('1')
    expect(cardValue('Latest feeding')).toBe('12:30 AM · 5 oz')
  })

  it('follows the period filter while today cards stay fixed', async () => {
    render(<Statistics period={{ preset: 'custom', start: '2026-12-26', end: '2026-12-26' }} />)
    await waitFor(() => expect(screen.getByText('1 day(s) in period')).toBeInTheDocument())
    expect(cardValue("Today's total")).toBe('5 oz')
    expect(cardValue("Today's completed sessions")).toBe('1')
    expect(cardValue('Daily average')).toBe('3 oz/day')
    expect(cardValue('Weekly average')).toBe('21 oz/week') // 3 / (1/7)
    expect(cardValue('Average per feeding')).toBe('3 oz')
    expect(cardValue('Latest feeding')).toBe('10:00 AM · 3 oz')
  })

  it('shows empty states with no data', async () => {
    await db.records.clear()
    await refreshRecords()
    render(<Statistics period={{ preset: '7d' }} />)
    expect(await screen.findByText('No completed feedings yet.')).toBeInTheDocument()
    expect(cardValue("Today's total")).toBe('0 oz')
    expect(cardValue('Latest feeding')).toBe('—')
  })
})
