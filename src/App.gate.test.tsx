import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SyncState } from './lib/syncEngine'

const gateMock = vi.hoisted(() => ({
  configured: true,
  state: {
    status: 'initializing',
    email: null,
    lastSyncedAt: null,
    error: null,
  } as SyncState,
}))

vi.mock('./lib/supabase', () => ({
  createSupabase: () => (gateMock.configured ? {} : null),
}))

vi.mock('./lib/syncEngine', () => ({
  initSync: () => () => {},
  useSyncState: () => gateMock.state,
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
}))

import App from './App'

describe('App auth gate', () => {
  beforeEach(() => {
    gateMock.configured = true
    gateMock.state = {
      status: 'initializing',
      email: null,
      lastSyncedAt: null,
      error: null,
    }
  })

  it('shows a checking state while the session restores', () => {
    render(<App />)
    expect(screen.getByRole('status')).toHaveTextContent('Checking sign-in')
    expect(screen.queryByRole('heading', { name: 'Preparation' })).not.toBeInTheDocument()
  })

  it('shows the login screen when signed out and hides the tracker', () => {
    gateMock.state = { ...gateMock.state, status: 'signed-out' }
    render(<App />)
    expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Preparation' })).not.toBeInTheDocument()
  })

  it('renders the tracker once signed in', () => {
    gateMock.state = {
      status: 'synced',
      email: 'parent@example.com',
      lastSyncedAt: '2026-12-28T04:00:00.000Z',
      error: null,
    }
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Preparation' })).toBeInTheDocument()
    expect(screen.getByText('parent@example.com')).toBeInTheDocument()
  })

  it('renders local-only when Supabase is not configured', () => {
    gateMock.configured = false
    gateMock.state = { ...gateMock.state, status: 'unconfigured' }
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Preparation' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Log in' })).not.toBeInTheDocument()
  })
})
