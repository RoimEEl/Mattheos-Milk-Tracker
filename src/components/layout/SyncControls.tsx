import { Cloud } from 'lucide-react'
import { useState } from 'react'
import { getSyncEmail } from '../../lib/supabase'
import { sendMagicLink, useSyncState } from '../../lib/syncEngine'

/** One-click magic-link sign-in for the single configured email. Hidden when signed in or unconfigured. */
export function SyncControls() {
  const state = useSyncState()
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const syncEmail = getSyncEmail()

  if (state.status === 'unconfigured' || state.email || syncEmail === '') return null

  const handleSend = async () => {
    setError(null)
    setMessage(null)
    setSending(true)
    try {
      await sendMagicLink(syncEmail)
      setMessage(`Check ${syncEmail} for a sign-in link.`)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not send sign-in link.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <button
        type="button"
        onClick={() => void handleSend()}
        disabled={sending}
        className="flex items-center gap-1 rounded-xl border border-sage bg-card px-3 py-2 text-sm font-medium text-forest transition hover:bg-soft-sage disabled:opacity-60"
      >
        <Cloud className="h-4 w-4" aria-hidden="true" /> {sending ? 'Sending…' : 'Sign in to sync'}
      </button>
      {message && (
        <span role="status" className="font-medium text-forest">
          {message}
        </span>
      )}
      {error && (
        <span role="alert" className="font-medium text-coral-dark">
          {error}
        </span>
      )}
    </div>
  )
}
