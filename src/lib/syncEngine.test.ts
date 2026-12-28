import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { initSync, sendMagicLink } from './syncEngine'

describe('sendMagicLink', () => {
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
})
