import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FilterBar } from './FilterBar'

describe('FilterBar', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('switches presets', async () => {
    const onChange = vi.fn()
    render(<FilterBar value={{ preset: '7d' }} onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Last 30 days' }))
    expect(onChange).toHaveBeenCalledWith({ preset: '30d' })
    await userEvent.click(screen.getByRole('button', { name: 'All time' }))
    expect(onChange).toHaveBeenCalledWith({ preset: 'all' })
  })

  it('initializes a custom range ending today and edits its bounds', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-28T04:00:00.000Z'))
    const onChange = vi.fn()
    render(<FilterBar value={{ preset: '7d' }} onChange={onChange} />)

    await userEvent.click(screen.getByRole('button', { name: 'Custom' }))
    expect(onChange).toHaveBeenCalledWith({
      preset: 'custom',
      start: '2026-12-22',
      end: '2026-12-28',
    })
  })

  it('shows date inputs for a custom selection', async () => {
    const onChange = vi.fn()
    render(
      <FilterBar
        value={{ preset: 'custom', start: '2026-12-01', end: '2026-12-10' }}
        onChange={onChange}
      />,
    )
    const from = screen.getByLabelText('From')
    expect(from).toHaveValue('2026-12-01')
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-12-15' } })
    expect(onChange).toHaveBeenLastCalledWith({
      preset: 'custom',
      start: '2026-12-01',
      end: '2026-12-15',
    })
  })
})
