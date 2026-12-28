import { Check } from 'lucide-react'
import { useState } from 'react'
import { useNow } from '../../hooks/useNow'
import { markConsumed, useRecords } from '../../lib/recordStore'
import { formatElapsed, formatManilaTime } from '../../lib/time'
import type { FeedingRecord } from '../../types/feeding'

interface ActiveCardProps {
  record: FeedingRecord
  now: Date
}

function ActiveCard({ record, now }: ActiveCardProps) {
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

/** List of currently active (unconsumed) feedings with live timers. */
export function ActiveFeedings() {
  const now = useNow(1000)
  const active = useRecords().filter((r) => r.status === 'active')

  if (active.length === 0) {
    return (
      <div className="rounded-xl bg-soft-sage p-4 text-sm">
        Active feedings will appear here.
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {active.map((record) => (
        <ActiveCard key={record.id} record={record} now={now} />
      ))}
    </div>
  )
}
