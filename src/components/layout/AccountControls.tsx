import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { signOut, useSyncState } from '../../lib/syncEngine'

/** Signed-in account label and log out button. Hidden when unconfigured or signed out. */
export function AccountControls() {
  const state = useSyncState()
  const [error, setError] = useState<string | null>(null)
  const [signingOut, setSigningOut] = useState(false)

  if (state.status === 'unconfigured' || !state.email) return null

  const handleSignOut = async () => {
    setError(null)
    setSigningOut(true)
    try {
      await signOut()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not log out.')
      setSigningOut(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="flex items-center gap-1 rounded-xl bg-soft-sage px-3 py-2 font-medium text-forest">
        {state.email}
      </span>
      <button
        type="button"
        onClick={() => void handleSignOut()}
        disabled={signingOut}
        className="flex items-center gap-1 rounded-xl border border-sage bg-card px-3 py-2 font-medium text-forest transition hover:bg-soft-sage disabled:opacity-60"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
      </button>
      {error && (
        <span role="alert" className="font-medium text-coral-dark">
          {error}
        </span>
      )}
    </div>
  )
}
