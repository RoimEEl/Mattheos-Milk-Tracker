import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SyncState } from '../../lib/syncEngine'

const syncMock = vi.hoisted(() => ({
  state: {
    status: 'signed-out',
    email: null,
    lastSyncedAt: null,
    error: null,
  } as SyncState,
  sendMagicLink: vi.fn(),
}))

vi.mock('../../lib/syncEngine', () => ({
  useSyncState: () => syncMock.state,
  sendMagicLink: syncMock.sendMagicLink,
}))

import { SyncControls } from './SyncControls'

describe('SyncControls', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_SYNC_EMAIL', 'parent@example.com')
    syncMock.state = { status: 'signed-out', email: null, lastSyncedAt: null, error: null }
    syncMock.sendMagicLink.mockReset()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('hides itself when sync is unconfigured', () => {
    syncMock.state = { ...syncMock.state, status: 'unconfigured' }
    const { container } = render(<SyncControls />)
    expect(container).toBeEmptyDOMElement()
  })

  it('hides itself when no sync email is configured', () => {
    vi.stubEnv('VITE_SYNC_EMAIL', '')
    const { container } = render(<SyncControls />)
    expect(container).toBeEmptyDOMElement()
  })

  it('sends a magic link to the fixed email without any input', async () => {
    syncMock.sendMagicLink.mockResolvedValue(undefined)
    render(<SyncControls />)
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sign in to sync' }))

    await waitFor(() =>
      expect(syncMock.sendMagicLink).toHaveBeenCalledWith('parent@example.com'),
    )
    expect(await screen.findByRole('status')).toHaveTextContent('Check parent@example.com')
  })

  it('shows send errors', async () => {
    syncMock.sendMagicLink.mockRejectedValue(new Error('Rate limit exceeded'))
    render(<SyncControls />)
    fireEvent.click(screen.getByRole('button', { name: 'Sign in to sync' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Rate limit exceeded')
  })

  it('hides itself once signed in', () => {
    syncMock.state = {
      status: 'synced',
      email: 'parent@example.com',
      lastSyncedAt: '2026-12-28T04:00:00.000Z',
      error: null,
    }
    const { container } = render(<SyncControls />)
    expect(container).toBeEmptyDOMElement()
  })
})
