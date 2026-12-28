import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SyncState } from '../../lib/syncEngine'

const syncMock = vi.hoisted(() => ({
  state: {
    status: 'signed-out',
    email: null,
    lastSyncedAt: null,
    error: null,
  } as SyncState,
  signOut: vi.fn(),
}))

vi.mock('../../lib/syncEngine', () => ({
  useSyncState: () => syncMock.state,
  signOut: syncMock.signOut,
}))

import { AccountControls } from './AccountControls'

describe('AccountControls', () => {
  beforeEach(() => {
    syncMock.state = { status: 'signed-out', email: null, lastSyncedAt: null, error: null }
    syncMock.signOut.mockReset()
  })

  it('hides itself when unconfigured or signed out', () => {
    const { container, rerender } = render(<AccountControls />)
    expect(container).toBeEmptyDOMElement()

    syncMock.state = { ...syncMock.state, status: 'unconfigured' }
    rerender(<AccountControls />)
    expect(container).toBeEmptyDOMElement()
  })

  it('shows the email and logs out', async () => {
    syncMock.state = {
      status: 'synced',
      email: 'parent@example.com',
      lastSyncedAt: '2026-12-28T04:00:00.000Z',
      error: null,
    }
    syncMock.signOut.mockResolvedValue(undefined)
    render(<AccountControls />)
    expect(screen.getByText('parent@example.com')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Log out/ }))
    expect(syncMock.signOut).toHaveBeenCalled()
  })

  it('shows log-out errors', async () => {
    syncMock.state = {
      status: 'error',
      email: 'parent@example.com',
      lastSyncedAt: null,
      error: null,
    }
    syncMock.signOut.mockRejectedValue(new Error('Network error'))
    render(<AccountControls />)
    fireEvent.click(screen.getByRole('button', { name: /Log out/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Network error')
  })
})
