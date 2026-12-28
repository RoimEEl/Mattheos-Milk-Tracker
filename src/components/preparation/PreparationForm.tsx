import { Heart } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { addPreparedRecord, beginBreastmilk } from '../../lib/recordStore'
import { isValidPreparedAmount } from '../../lib/validation'
import { SectionCard } from '../ui/SectionCard'
import { ActiveFeedings } from './ActiveFeedings'

/** Form for logging a newly prepared formula bottle, starting breastmilk, and active timers. */
export function PreparationForm() {
  const [amount, setAmount] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [breastmilkError, setBreastmilkError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [startingBreastmilk, setStartingBreastmilk] = useState(false)

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (submitting) return
    const value = Number(amount)
    if (amount.trim() === '' || !isValidPreparedAmount(value)) {
      setError('Enter an amount greater than 0 oz.')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      await addPreparedRecord(value)
      setAmount('')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save feeding. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleBeginBreastmilk = async () => {
    if (startingBreastmilk) return
    setBreastmilkError(null)
    setStartingBreastmilk(true)
    try {
      await beginBreastmilk()
    } catch (err: unknown) {
      setBreastmilkError(
        err instanceof Error ? err.message : 'Could not start breastmilk session. Please try again.',
      )
    } finally {
      setStartingBreastmilk(false)
    }
  }

  return (
    <SectionCard title="Preparation">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-sage/30 bg-ivory p-4">
          <form onSubmit={handleSubmit} noValidate>
            <label htmlFor="prepared-amount" className="text-sm font-medium text-forest">
              Amount prepared (oz)
            </label>
            <input
              id="prepared-amount"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 4.5"
              className="mt-2 w-full rounded-xl border border-sage/40 bg-card px-3 py-2 text-forest focus:border-sage focus:outline-none"
            />
            {error && (
              <p role="alert" className="mt-2 text-xs font-medium text-coral-dark">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="mt-3 w-full rounded-xl bg-sage px-4 py-2 font-heading font-bold text-forest transition hover:brightness-95 disabled:opacity-60"
            >
              Submit
            </button>
          </form>
          <div className="mt-4 border-t border-sage/25 pt-4">
            <button
              type="button"
              onClick={() => void handleBeginBreastmilk()}
              disabled={startingBreastmilk}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose px-4 py-2 font-heading font-bold text-forest transition hover:brightness-95 disabled:opacity-60"
            >
              <Heart className="h-4 w-4" aria-hidden="true" /> Begin breastmilk
            </button>
            {breastmilkError && (
              <p role="alert" className="mt-2 text-xs font-medium text-coral-dark">
                {breastmilkError}
              </p>
            )}
          </div>
        </div>
        <ActiveFeedings />
      </div>
    </SectionCard>
  )
}
