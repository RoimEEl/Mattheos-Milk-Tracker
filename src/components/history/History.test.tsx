import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../lib/db'
import { getAllRecords } from '../../lib/records'
import { refreshRecords } from '../../lib/recordStore'
import type { FeedingRecord } from '../../types/feeding'
import { History } from './History'

const NOW = new Date('2026-12-28T04:00:00.000Z') // Dec 28, 12:00 Manila

const records: FeedingRecord[] = [
  {
    id: 'r1',
    type: 'formula',
    preparedAmount: 5,
    consumedAmount: 4,
    preparedAt: '2026-12-27T16:00:00.000Z',
    consumedAt: '2026-12-27T16:30:00.000Z', // Dec 28 00:30 Manila
    status: 'completed',
    createdAt: '2026-12-27T16:00:00.000Z',
  },
  {
    id: 'r2',
    type: 'formula',
    preparedAmount: 4,
    consumedAmount: 3,
    preparedAt: '2026-12-26T01:00:00.000Z',
    consumedAt: '2026-12-26T02:00:00.000Z', // Dec 26 10:00 Manila
    status: 'completed',
    createdAt: '2026-12-26T01:00:00.000Z',
  },
  {
    id: 'a1',
    type: 'formula',
    preparedAmount: 2,
    consumedAmount: null,
    preparedAt: '2026-12-28T03:00:00.000Z',
    consumedAt: null,
    status: 'active',
    createdAt: '2026-12-28T03:00:00.000Z',
  },
]

describe('History', () => {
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

  it('groups completed records by Manila date, newest first, with daily totals', async () => {
    const { container } = render(<History period={{ preset: '7d' }} />)
    await waitFor(() => expect(screen.getByText('4 oz total')).toBeInTheDocument())

    const headings = screen.getAllByRole('heading', { level: 3 })
    expect(headings.map((h) => h.textContent)).toEqual([
      'Mon, Dec 28, 2026',
      'Sat, Dec 26, 2026',
    ])
    expect(screen.getByText('3 oz total')).toBeInTheDocument()
    expect(screen.queryByText('2 oz prepared')).not.toBeInTheDocument()
    expect(container.textContent).toContain('00:30:00')
    expect(container.textContent).toContain('01:00:00')
  })

  it('applies the selected period filter', async () => {
    render(<History period={{ preset: 'custom', start: '2026-12-26', end: '2026-12-26' }} />)
    await waitFor(() => expect(screen.getByText('3 oz total')).toBeInTheDocument())
    expect(screen.queryByText('4 oz total')).not.toBeInTheDocument()
  })

  it('shows an empty state when the period has no records', async () => {
    render(<History period={{ preset: 'custom', start: '2026-01-01', end: '2026-01-02' }} />)
    expect(await screen.findByText('No completed feedings in this period.')).toBeInTheDocument()
  })

  it('edits prepared and consumed amounts and recalculates', async () => {
    render(<History period={{ preset: '7d' }} />)
    fireEvent.click((await screen.findAllByLabelText('Edit feeding'))[0])

    fireEvent.change(screen.getByLabelText('Consumed amount (oz)'), { target: { value: '2.5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(async () => {
      const stored = await getAllRecords()
      expect(stored.find((r) => r.id === 'r1')?.consumedAmount).toBe(2.5)
      expect(screen.getAllByText('2.5 oz')).toHaveLength(2) // consumed and remaining
    })
  })

  it('rejects consumed amounts above prepared', async () => {
    render(<History period={{ preset: '7d' }} />)
    fireEvent.click((await screen.findAllByLabelText('Edit feeding'))[0])

    fireEvent.change(screen.getByLabelText('Consumed amount (oz)'), { target: { value: '9' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('between 0 and the prepared')
    expect((await getAllRecords()).find((r) => r.id === 'r1')?.consumedAmount).toBe(4)
  })

  it('shows breastmilk records with badge and edits consumed oz only', async () => {
    await db.records.put({
      id: 'bm1',
      type: 'breastmilk',
      preparedAmount: null,
      consumedAmount: 2.5,
      preparedAt: '2026-12-27T17:00:00.000Z', // Dec 28 01:00 Manila
      consumedAt: '2026-12-27T17:20:00.000Z', // Dec 28 01:20 Manila
      status: 'completed',
      createdAt: '2026-12-27T17:00:00.000Z',
    })
    await refreshRecords()
    render(<History period={{ preset: '7d' }} />)

    const badge = await screen.findByText('Breastmilk')
    const article = badge.closest('article')!
    expect(within(article).getByText(/Started Dec 28, 2026, 1:00 AM/)).toBeInTheDocument()
    expect(within(article).getByText(/Ended Dec 28, 2026, 1:20 AM/)).toBeInTheDocument()
    expect(within(article).getByText('00:20:00')).toBeInTheDocument()
    expect(within(article).queryByText(/Prepared/)).not.toBeInTheDocument()
    expect(within(article).queryByText(/Remaining/)).not.toBeInTheDocument()

    fireEvent.click(within(article).getByLabelText('Edit feeding'))
    expect(screen.queryByLabelText('Prepared amount (oz)')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Consumed amount (oz)'), { target: { value: '3' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(async () => {
      expect((await getAllRecords()).find((r) => r.id === 'bm1')?.consumedAmount).toBe(3)
    })
  })

  it('surfaces edit and delete failures', async () => {
    render(<History period={{ preset: '7d' }} />)
    const putSpy = vi.spyOn(db.records, 'put').mockRejectedValueOnce(new Error('Disk full'))
    fireEvent.click((await screen.findAllByLabelText('Edit feeding'))[0])
    fireEvent.change(screen.getByLabelText('Consumed amount (oz)'), { target: { value: '2' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Disk full')
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
    expect((await getAllRecords()).find((r) => r.id === 'r1')?.consumedAmount).toBe(4)
    putSpy.mockRestore()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    const deleteSpy = vi.spyOn(db.records, 'delete').mockRejectedValueOnce(new Error('Locked'))
    fireEvent.click(screen.getAllByLabelText('Delete feeding')[0])
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Locked')
    expect((await getAllRecords()).map((r) => r.id)).toContain('r1')
    deleteSpy.mockRestore()
  })

  it('deletes only after confirmation', async () => {
    render(<History period={{ preset: '7d' }} />)
    const deleteButtons = await screen.findAllByLabelText('Delete feeding')
    fireEvent.click(deleteButtons[0])

    const confirmArea = screen.getByText('Delete this record?').parentElement!
    fireEvent.click(within(confirmArea).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByText('Delete this record?')).not.toBeInTheDocument()
    expect((await getAllRecords()).map((r) => r.id)).toContain('r1')

    fireEvent.click(screen.getAllByLabelText('Delete feeding')[0])
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await act(async () => {
      await waitFor(async () => {
        expect((await getAllRecords()).map((r) => r.id)).not.toContain('r1')
      })
    })
    expect(screen.queryByText('4 oz total')).not.toBeInTheDocument()
  })
})
