import { Milk } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { signInWithPassword } from '../../lib/syncEngine'

/** Full-page login gate shown when Supabase is configured and nobody is signed in. */
export function LoginScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const trimmed = email.trim()
    if (trimmed === '' || !trimmed.includes('@')) {
      setError('Enter a valid email address.')
      return
    }
    if (password === '') {
      setError('Enter your password.')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      await signInWithPassword(trimmed, password)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not sign in.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-ivory px-4">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-sm space-y-4 rounded-2xl border border-sage/25 bg-card p-6 shadow-sm"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-soft-sage text-forest">
            <Milk className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-bold">Mattheo's Milk Tracker</h1>
            <p className="text-sm text-muted">Log in to continue</p>
          </div>
        </div>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-forest">Email</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            className="w-full rounded-xl border border-sage/40 bg-card px-3 py-2 text-sm text-forest focus:border-sage focus:outline-none"
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-forest">Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="w-full rounded-xl border border-sage/40 bg-card px-3 py-2 text-sm text-forest focus:border-sage focus:outline-none"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm font-medium text-coral-dark">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-sage px-3 py-2 text-sm font-semibold text-forest transition hover:brightness-95 disabled:opacity-60"
        >
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </main>
  )
}
