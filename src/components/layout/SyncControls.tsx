import { Cloud, LogOut } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { sendMagicLink, signOut, useSyncState, type SyncState } from '../../lib/syncEngine'

function statusText(state: SyncState): string {
  switch (state.status) {
    case 'syncing':
      return 'Syncing…'
    case 'synced':
      return 'Synced'
    case 'offline':
      return 'Offline — will sync later'
    case 'error':
      return `Sync error: ${state.error ?? 'unknown'}`
    default:
      return ''
  }
}

/** Email magic-link sign-in and sync status controls. Hidden when Supabase is unconfigured. */
export function SyncControls() {
  const state = useSyncState()
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  if (state.status === 'unconfigured') return null

  const handleSend = async (event: FormEvent) => {
    event.preventDefault()
    const trimmed = email.trim()
    if (trimmed === '' || !trimmed.includes('@')) {
      setError('Enter a valid email address.')
      return
    }
    setError(null)
    setMessage(null)
    setSending(true)
    try {
      await sendMagicLink(trimmed)
      setMessage('Check your email for a sign-in link.')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not send sign-in link.')
    } finally {
      setSending(false)
    }
  }

  if (state.email) {
    return (
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="flex items-center gap-1 rounded-xl bg-soft-sage px-3 py-2 font-medium text-forest">
          <Cloud className="h-4 w-4" aria-hidden="true" /> {state.email}
        </span>
        <span aria-live="polite" className={state.status === 'error' ? 'text-coral-dark' : 'text-muted'}>
          {statusText(state)}
        </span>
        <button
          type="button"
          onClick={() => void signOut()}
          className="flex items-center gap-1 rounded-xl border border-sage bg-card px-3 py-2 font-medium text-forest transition hover:bg-soft-sage"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" /> Sign out
        </button>
      </div>
    )
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1 rounded-xl border border-sage bg-card px-3 py-2 text-sm font-medium text-forest transition hover:bg-soft-sage"
      >
        <Cloud className="h-4 w-4" aria-hidden="true" /> Sync
      </button>
      {open && (
        <form
          onSubmit={handleSend}
          noValidate
          className="absolute right-0 z-10 mt-2 w-72 space-y-2 rounded-xl border border-sage/30 bg-card p-3 shadow-md"
        >
          <p className="text-xs text-forest">
            Sign in with email to sync feedings across devices. Your data stays on this device too.
          </p>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="parent@example.com"
            aria-label="Email for sync"
            className="w-full rounded-xl border border-sage/40 bg-card px-3 py-2 text-sm text-forest focus:border-sage focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending}
            className="w-full rounded-xl bg-sage px-3 py-2 text-sm font-semibold text-forest transition hover:brightness-95 disabled:opacity-60"
          >
            Send magic link
          </button>
          {message && (
            <p role="status" className="text-xs font-medium text-forest">
              {message}
            </p>
          )}
          {error && (
            <p role="alert" className="text-xs font-medium text-coral-dark">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  )
}
