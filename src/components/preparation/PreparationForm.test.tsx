import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../../lib/db'
import {
  addPreparedRecord,
  beginBreastmilk,
  endBreastmilk,
  refreshRecords,
} from '../../lib/recordStore'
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

  it('tracks multiple active feedings independently and restores them after reopening', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    vi.setSystemTime(new Date('2026-12-28T01:00:00.000Z'))
    await act(async () => {
      await addPreparedRecord(3)
    })
    await act(async () => {
      vi.setSystemTime(new Date('2026-12-28T01:00:20.000Z'))
      await addPreparedRecord(4.5)
    })
    await act(async () => {
      vi.setSystemTime(new Date('2026-12-28T01:00:25.000Z'))
    })
    const { unmount } = render(<PreparationForm />)
    const timers = screen.getAllByLabelText('Elapsed time').map((t) => t.textContent)
    expect(timers.sort()).toEqual(['00:00:05', '00:00:25'])
    expect(screen.getByText('3 oz prepared')).toBeInTheDocument()
    expect(screen.getByText('4.5 oz prepared')).toBeInTheDocument()

    unmount()
    await act(async () => {
      await refreshRecords()
    })
    render(<PreparationForm />)
    const restored = screen.getAllByLabelText('Elapsed time').map((t) => t.textContent)
    expect(restored.sort()).toEqual(['00:00:05', '00:00:25'])

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    const ticked = screen.getAllByLabelText('Elapsed time').map((t) => t.textContent)
    expect(ticked.sort()).toEqual(['00:00:06', '00:00:26'])
  })

  it('supports long durations and midnight crossings from timestamps', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    vi.setSystemTime(new Date('2026-12-29T06:00:00.000Z'))
    await db.records.put({
      id: 'long',
      type: 'formula',
      preparedAmount: 4,
      consumedAmount: null,
      preparedAt: '2026-12-28T00:00:00.000Z', // 30 hours earlier, crosses midnight
      consumedAt: null,
      status: 'active',
      createdAt: '2026-12-28T00:00:00.000Z',
    })
    await act(async () => {
      await refreshRecords()
    })
    render(<PreparationForm />)
    expect(screen.getByLabelText('Elapsed time')).toHaveTextContent('30:00:00')
  })

  it('surfaces storage failures for formula and breastmilk starts', async () => {
    const addSpy = vi.spyOn(db.records, 'add').mockRejectedValue(new Error('Storage full'))
    render(<PreparationForm />)
    fireEvent.change(screen.getByLabelText('Amount prepared (oz)'), {
      target: { value: '4' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Storage full')
    expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled()

    fireEvent.click(screen.getByRole('button', { name: /Begin breastmilk/ }))
    await waitFor(() =>
      expect(screen.getAllByRole('alert').map((a) => a.textContent)).toEqual([
        'Storage full',
        'Storage full',
      ]),
    )
    expect(screen.getByRole('button', { name: /Begin breastmilk/ })).toBeEnabled()
    addSpy.mockRestore()
  })

  it('ignores a rapid double submit', async () => {
    render(<PreparationForm />)
    fireEvent.change(screen.getByLabelText('Amount prepared (oz)'), {
      target: { value: '5' },
    })
    const button = screen.getByRole('button', { name: 'Submit' })
    fireEvent.click(button)
    fireEvent.click(button)

    expect(await screen.findByText('5 oz prepared')).toBeInTheDocument()
    expect(await getAllRecords()).toHaveLength(1)
  })

  it('shows the error when CONSUMED cannot complete a record', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-28T04:00:00.000Z'))
    await db.records.put({
      id: 'future',
      type: 'formula',
      preparedAmount: 4,
      consumedAmount: null,
      preparedAt: '2026-12-28T05:00:00.000Z',
      consumedAt: null,
      status: 'active',
      createdAt: '2026-12-28T05:00:00.000Z',
    })
    await act(async () => {
      await refreshRecords()
    })
    render(<PreparationForm />)
    fireEvent.click(screen.getByRole('button', { name: /CONSUMED/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid completion time')
    expect((await getAllRecords())[0].status).toBe('active')
  })

  it('begins breastmilk, ends it with captured time, then saves manual oz', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-28T01:00:00.000Z'))
    render(<PreparationForm />)

    fireEvent.click(screen.getByRole('button', { name: /Begin breastmilk/ }))
    expect(await screen.findByText('Breastmilk session')).toBeInTheDocument()
    expect(screen.getByLabelText('Elapsed time')).toHaveTextContent('00:00:00')
    expect(screen.getByRole('button', { name: 'End' })).toBeInTheDocument()

    vi.setSystemTime(new Date('2026-12-28T01:20:00.000Z'))
    fireEvent.click(screen.getByRole('button', { name: 'End' }))
    expect(await screen.findByText('Breastmilk session ended')).toBeInTheDocument()
    expect(screen.getByText('00:20:00')).toBeInTheDocument()

    const input = screen.getByLabelText('Breastmilk consumed amount (oz)')
    fireEvent.change(input, { target: { value: '-1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('0 oz or greater')

    fireEvent.change(input, { target: { value: '3.5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(async () => {
      const records = await getAllRecords()
      expect(records).toHaveLength(1)
      expect(records[0]).toMatchObject({
        type: 'breastmilk',
        preparedAmount: null,
        status: 'completed',
        consumedAmount: 3.5,
        preparedAt: '2026-12-28T01:00:00.000Z',
        consumedAt: '2026-12-28T01:20:00.000Z',
      })
      expect(screen.queryByText('Breastmilk session ended')).not.toBeInTheDocument()
    })
  })

  it('keeps an ended breastmilk session pending across refresh', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-28T01:00:00.000Z'))
    await act(async () => {
      await beginBreastmilk()
    })
    const id = (await getAllRecords())[0].id
    await act(async () => {
      await endBreastmilk(id, new Date('2026-12-28T01:05:00.000Z'))
    })
    await act(async () => {
      await refreshRecords()
    })
    render(<PreparationForm />)
    expect(screen.getByText('Breastmilk session ended')).toBeInTheDocument()
    expect(screen.getByLabelText('Breastmilk consumed amount (oz)')).toBeInTheDocument()
    expect(screen.getByText('00:05:00')).toBeInTheDocument()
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
