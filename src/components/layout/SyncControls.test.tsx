import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SyncState } from '../../lib/syncEngine'

const syncMock = vi.hoisted(() => ({
  state: {
    status: 'signed-out',
    email: null,
    lastSyncedAt: null,
    error: null,
  } as SyncState,
  sendMagicLink: vi.fn(),
  signOut: vi.fn(),
}))

vi.mock('../../lib/syncEngine', () => ({
  useSyncState: () => syncMock.state,
  sendMagicLink: syncMock.sendMagicLink,
  signOut: syncMock.signOut,
}))

import { SyncControls } from './SyncControls'

describe('SyncControls', () => {
  beforeEach(() => {
    syncMock.state = { status: 'signed-out', email: null, lastSyncedAt: null, error: null }
    syncMock.sendMagicLink.mockReset()
    syncMock.signOut.mockReset()
  })

  it('hides itself when sync is unconfigured', () => {
    syncMock.state = { ...syncMock.state, status: 'unconfigured' }
    const { container } = render(<SyncControls />)
    expect(container).toBeEmptyDOMElement()
  })

  it('sends a magic link to the entered email', async () => {
    syncMock.sendMagicLink.mockResolvedValue(undefined)
    render(<SyncControls />)
    fireEvent.click(screen.getByRole('button', { name: 'Sync' }))
    fireEvent.change(screen.getByLabelText('Email for sync'), {
      target: { value: 'parent@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send magic link' }))

    await waitFor(() =>
      expect(syncMock.sendMagicLink).toHaveBeenCalledWith('parent@example.com'),
    )
    expect(await screen.findByRole('status')).toHaveTextContent('Check your email')
  })

  it('validates the email and shows send errors', async () => {
    syncMock.sendMagicLink.mockRejectedValue(new Error('Rate limit exceeded'))
    render(<SyncControls />)
    fireEvent.click(screen.getByRole('button', { name: 'Sync' }))
    fireEvent.click(screen.getByRole('button', { name: 'Send magic link' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('valid email')
    expect(syncMock.sendMagicLink).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText('Email for sync'), {
      target: { value: 'parent@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Send magic link' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Rate limit exceeded')
  })

  it('shows the signed-in email, status and sign out', async () => {
    syncMock.state = {
      status: 'synced',
      email: 'parent@example.com',
      lastSyncedAt: '2026-12-28T04:00:00.000Z',
      error: null,
    }
    render(<SyncControls />)
    expect(screen.getByText('parent@example.com')).toBeInTheDocument()
    expect(screen.getByText('Synced')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Sign out/ }))
    expect(syncMock.signOut).toHaveBeenCalled()
  })
})
