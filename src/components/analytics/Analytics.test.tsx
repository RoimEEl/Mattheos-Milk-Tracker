import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../lib/db'
import { refreshRecords } from '../../lib/recordStore'
import type { FeedingRecord } from '../../types/feeding'
import { Analytics } from './Analytics'

const NOW = new Date('2026-12-28T04:00:00.000Z')

const records: FeedingRecord[] = [
  {
    id: 'r1',
    type: 'formula',
    preparedAmount: 5,
    consumedAmount: 4,
    preparedAt: '2026-12-27T16:00:00.000Z',
    consumedAt: '2026-12-27T16:30:00.000Z',
    status: 'completed',
    createdAt: '2026-12-27T16:00:00.000Z',
  },
]

describe('Analytics', () => {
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

  it('renders all four charts', async () => {
    render(<Analytics period={{ preset: '7d' }} />)
    for (const title of [
      'Daily consumption (oz)',
      'Weekly consumption (oz)',
      'Feeding distribution (oz by time of day)',
      'Feeding duration trend (minutes)',
    ]) {
      expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument()
    }
    expect(screen.queryByText('No completed feedings in this period.')).not.toBeInTheDocument()
  })

  it('shows empty states when the period has no completed feedings', async () => {
    render(<Analytics period={{ preset: 'custom', start: '2026-01-01', end: '2026-01-02' }} />)
    expect(await screen.findAllByText('No completed feedings in this period.')).toHaveLength(4)
  })
})
