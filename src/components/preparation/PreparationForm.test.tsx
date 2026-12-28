import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../lib/db'
import { addPreparedRecord, refreshRecords } from '../../lib/recordStore'
import { getAllRecords } from '../../lib/records'
import { PreparationForm } from './PreparationForm'

describe('PreparationForm and active timers', () => {
  beforeEach(async () => {
    await db.records.clear()
    await refreshRecords()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('creates an active record from a fractional amount', async () => {
    render(<PreparationForm />)
    fireEvent.change(screen.getByLabelText('Amount prepared (oz)'), {
      target: { value: '4.5' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))

    expect(await screen.findByText('4.5 oz prepared')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /CONSUMED/ })).toBeInTheDocument()
    const records = await getAllRecords()
    expect(records).toHaveLength(1)
    expect(records[0].status).toBe('active')
    expect(records[0].preparedAmount).toBe(4.5)
  })

  it('rejects zero and negative amounts', async () => {
    render(<PreparationForm />)
    const input = screen.getByLabelText('Amount prepared (oz)')
    for (const value of ['0', '-3', '']) {
      fireEvent.change(input, { target: { value } })
      fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
      expect(await screen.findByRole('alert')).toHaveTextContent('greater than 0 oz')
    }
    expect(await getAllRecords()).toHaveLength(0)
  })

  it('ticks each timer independently from its prepared timestamp', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    vi.setSystemTime(new Date('2026-12-28T01:00:00.000Z'))
    await act(async () => {
      await addPreparedRecord(4)
    })
    await act(async () => {
      vi.setSystemTime(new Date('2026-12-28T01:00:10.000Z'))
    })
    render(<PreparationForm />)
    expect(screen.getByLabelText('Elapsed time')).toHaveTextContent('00:00:10')

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(screen.getByLabelText('Elapsed time')).toHaveTextContent('00:00:11')
  })

  it('CONSUMED captures the click time and completes the record', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-28T01:00:00.000Z'))
    await act(async () => {
      await addPreparedRecord(5)
    })
    render(<PreparationForm />)
    expect(screen.getByText('5 oz prepared')).toBeInTheDocument()

    const clickTime = new Date('2026-12-28T01:42:17.000Z')
    vi.setSystemTime(clickTime)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /CONSUMED/ }))
    })

    await waitFor(async () => {
      const records = await getAllRecords()
      expect(records[0]).toMatchObject({
        status: 'completed',
        consumedAmount: 5,
        consumedAt: clickTime.toISOString(),
      })
      expect(screen.queryByRole('button', { name: /CONSUMED/ })).not.toBeInTheDocument()
    })
  })
})
