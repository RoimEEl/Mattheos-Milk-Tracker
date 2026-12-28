import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { db } from './lib/db'
import { refreshRecords } from './lib/recordStore'

vi.mock('./lib/supabase', () => ({ createSupabase: () => null }))

describe('App layout', () => {
  it('renders all main sections', () => {
    render(<App />)
    for (const heading of ['Preparation', 'Statistics', 'Analytics', 'History']) {
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
    }
  })
})

describe('App feeding flow', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-28T04:00:00.000Z'))
    await db.records.clear()
    await refreshRecords()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('prepares, consumes, and updates history and statistics', async () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText('Amount prepared (oz)'), {
      target: { value: '4.5' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(await screen.findByText('4.5 oz prepared')).toBeInTheDocument()

    vi.setSystemTime(new Date('2026-12-28T04:30:00.000Z'))
    fireEvent.click(screen.getByRole('button', { name: /CONSUMED/ }))

    await waitFor(() =>
      expect(screen.queryByText('4.5 oz prepared')).not.toBeInTheDocument(),
    )
    expect(await screen.findByText('4.5 oz total')).toBeInTheDocument()
    const todayCard = screen.getByText("Today's total").parentElement!
    expect(todayCard.textContent).toContain('4.5 oz')
    expect(screen.getByText("Today's completed sessions").parentElement!.textContent).toContain('1')
  })
})
