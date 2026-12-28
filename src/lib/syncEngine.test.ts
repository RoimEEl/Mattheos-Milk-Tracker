import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { getSyncState, initSync, sendMagicLink } from './syncEngine'
import { addPreparedRecord } from './recordStore'

type AuthCallback = (
  event: string,
  session: { user: { id: string; email: string } | null } | null,
) => void

describe('syncEngine', () => {
  let cleanup: (() => void) | undefined

  afterEach(() => {
    cleanup?.()
    cleanup = undefined
  })

  it('requests a magic link without creating new users', async () => {
    const signInWithOtp = vi.fn().mockResolvedValue({ error: null })
    const fakeClient = {
      auth: {
        onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
        signInWithOtp,
      },
    } as unknown as SupabaseClient

    cleanup = initSync(fakeClient)
    await sendMagicLink('parent@example.com')

    expect(signInWithOtp).toHaveBeenCalledWith({
      email: 'parent@example.com',
      options: {
        shouldCreateUser: false,
        emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
      },
    })
  })

  it('scopes pull, push and realtime to the signed-in user', async () => {
    let authCallback: AuthCallback | undefined
    const eq = vi.fn().mockResolvedValue({ data: [], error: null })
    const select = vi.fn(() => ({ eq }))
    const upsert = vi.fn().mockResolvedValue({ error: null })
    const on = vi.fn()
    const subscribe = vi.fn()
    const channelObj = { on, subscribe }
    on.mockReturnValue(channelObj)
    const channel = vi.fn(() => channelObj)
    const removeChannel = vi.fn().mockResolvedValue('ok')
    const fakeClient = {
      auth: {
        onAuthStateChange: vi.fn((callback: AuthCallback) => {
          authCallback = callback
          return { data: { subscription: { unsubscribe: vi.fn() } } }
        }),
        signInWithOtp: vi.fn(),
      },
      from: vi.fn(() => ({ select, upsert })),
      channel,
      removeChannel,
    } as unknown as SupabaseClient

    await addPreparedRecord(4)
    cleanup = initSync(fakeClient)
    authCallback?.('SIGNED_IN', { user: { id: 'user-1', email: 'parent@example.com' } })

    await vi.waitFor(() => expect(getSyncState().status).toBe('synced'))
    expect(eq).toHaveBeenCalledWith('user_id', 'user-1')
    expect(channel).toHaveBeenCalledWith('feeding_records_sync_user-1')
    expect(on).toHaveBeenCalledWith(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'feeding_records', filter: 'user_id=eq.user-1' },
      expect.any(Function),
    )
    expect(upsert).toHaveBeenCalledWith(
      [expect.objectContaining({ user_id: 'user-1' })],
      { onConflict: 'id' },
    )
  })
})
