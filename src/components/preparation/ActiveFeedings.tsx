import { Check, Square } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNow } from '../../hooks/useNow'
import {
  completeBreastmilk,
  endBreastmilk,
  markConsumed,
  useRecords,
} from '../../lib/recordStore'
import { formatElapsed, formatManilaTime } from '../../lib/time'
import type { FeedingRecord } from '../../types/feeding'

interface ActiveCardProps {
  record: FeedingRecord
  now: Date
}

function FormulaCard({ record, now }: ActiveCardProps) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const elapsed = now.getTime() - Date.parse(record.preparedAt)

  const handleConsumed = () => {
    const consumedAt = new Date()
    setPending(true)
    setError(null)
    void markConsumed(record.id, consumedAt).catch((err: unknown) => {
      setPending(false)
      setError(err instanceof Error ? err.message : 'Could not mark feeding as consumed.')
    })
  }

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-sage/30 bg-soft-sage p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-heading text-lg font-bold text-forest">
          {record.preparedAmount} oz prepared
        </p>
        <p className="text-xs">Prepared at {formatManilaTime(record.preparedAt)}</p>
        {error && (
          <p role="alert" className="mt-1 text-xs font-medium text-coral-dark">
            {error}
          </p>
        )}
      </div>
      <div className="flex items-center gap-4">
        <span
          className="font-mono text-2xl font-semibold tabular-nums text-forest"
          aria-label="Elapsed time"
        >
          {formatElapsed(elapsed)}
        </span>
        <button
          type="button"
          onClick={handleConsumed}
          disabled={pending}
          className="flex items-center gap-2 rounded-xl bg-sage px-5 py-2.5 font-heading font-bold text-forest shadow-sm transition hover:brightness-95 disabled:opacity-60"
        >
          <Check className="h-5 w-5" aria-hidden="true" /> CONSUMED
        </button>
      </div>
    </article>
  )
}

function BreastmilkActiveCard({ record, now }: ActiveCardProps) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const elapsed = now.getTime() - Date.parse(record.preparedAt)

  const handleEnd = () => {
    const endedAt = new Date()
    setPending(true)
    setError(null)
    void endBreastmilk(record.id, endedAt).catch((err: unknown) => {
      setPending(false)
      setError(err instanceof Error ? err.message : 'Could not end breastmilk session.')
    })
  }

  return (
    <article className="flex flex-col gap-3 rounded-xl border border-rose/60 bg-soft-sage p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-heading text-lg font-bold text-forest">Breastmilk session</p>
        <p className="text-xs">Started at {formatManilaTime(record.preparedAt)}</p>
        {error && (
          <p role="alert" className="mt-1 text-xs font-medium text-coral-dark">
            {error}
          </p>
        )}
      </div>
      <div className="flex items-center gap-4">
        <span
          className="font-mono text-2xl font-semibold tabular-nums text-forest"
          aria-label="Elapsed time"
        >
          {formatElapsed(elapsed)}
        </span>
        <button
          type="button"
          onClick={handleEnd}
          disabled={pending}
          className="flex items-center gap-2 rounded-xl bg-rose px-5 py-2.5 font-heading font-bold text-forest shadow-sm transition hover:brightness-95 disabled:opacity-60"
        >
          <Square className="h-4 w-4" aria-hidden="true" /> End
        </button>
      </div>
    </article>
  )
}

function BreastmilkPendingCard({ record }: { record: FeedingRecord }) {
  const [amount, setAmount] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const duration = formatElapsed(Date.parse(record.consumedAt!) - Date.parse(record.preparedAt))

  const handleSave = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    const value = Number(amount)
    if (amount.trim() === '' || !Number.isFinite(value) || value < 0) {
      setError('Enter an amount of 0 oz or greater.')
      return
    }
    setError(null)
    setSaving(true)
    try {
      await completeBreastmilk(record.id, value)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save amount.')
      setSaving(false)
    }
  }

  return (
    <article className="rounded-xl border border-rose/60 bg-ivory p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-heading text-lg font-bold text-forest">Breastmilk session ended</p>
        <p className="font-mono text-sm font-semibold tabular-nums text-forest">{duration}</p>
      </div>
      <p className="text-xs">
        Started {formatManilaTime(record.preparedAt)} · Ended {formatManilaTime(record.consumedAt!)}
      </p>
      <form onSubmit={handleSave} noValidate className="mt-3 flex flex-wrap items-end gap-2">
        <label className="text-xs font-medium text-forest">
          Consumed amount (oz)
          <input
            type="number"
            inputMode="decimal"
            step="any"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 3"
            aria-label="Breastmilk consumed amount (oz)"
            className="mt-1 block w-32 rounded-xl border border-rose/70 bg-card px-2 py-1.5 text-sm text-forest focus:border-sage focus:outline-none"
          />
        </label>
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-rose px-4 py-1.5 text-sm font-semibold text-forest transition hover:brightness-95 disabled:opacity-60"
        >
          Save
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-coral-dark">
          {error}
        </p>
      )}
    </article>
  )
}

/** List of active feedings and ended breastmilk sessions awaiting oz entry. */
export function ActiveFeedings() {
  const now = useNow(1000)
  const shown = useRecords().filter((r) => r.status === 'active' || r.status === 'pending')

  if (shown.length === 0) {
    return (
      <div className="rounded-xl bg-soft-sage p-4 text-sm">
        Active feedings will appear here.
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {shown.map((record) => {
        if (record.type === 'breastmilk') {
          return record.status === 'pending' ? (
            <BreastmilkPendingCard key={record.id} record={record} />
          ) : (
            <BreastmilkActiveCard key={record.id} record={record} now={now} />
          )
        }
        return record.status === 'active' ? (
          <FormulaCard key={record.id} record={record} now={now} />
        ) : null
      })}
    </div>
  )
}
