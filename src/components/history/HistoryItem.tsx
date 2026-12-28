import { Pencil, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { editRecordAmounts, removeRecord } from '../../lib/recordStore'
import { formatOz } from '../../lib/format'
import { formatElapsed, formatManilaDateTime } from '../../lib/time'
import type { FeedingRecord } from '../../types/feeding'

interface HistoryItemProps {
  record: FeedingRecord
}

/** One completed feeding record with edit and confirmed delete. */
export function HistoryItem({ record }: HistoryItemProps) {
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [prepared, setPrepared] = useState('')
  const [consumed, setConsumed] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const isBreastmilk = record.type === 'breastmilk'
  const duration = formatElapsed(Date.parse(record.consumedAt!) - Date.parse(record.preparedAt))
  const remaining = record.preparedAmount === null ? null : record.preparedAmount - (record.consumedAmount ?? 0)

  const typeBadge = (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold text-forest ${
        isBreastmilk ? 'bg-rose' : 'bg-sage'
      }`}
    >
      {isBreastmilk ? 'Breastmilk' : 'Formula'}
    </span>
  )

  const startEdit = () => {
    setPrepared(record.preparedAmount === null ? '' : String(record.preparedAmount))
    setConsumed(String(record.consumedAmount ?? 0))
    setError(null)
    setEditing(true)
  }

  const handleSave = async (event: FormEvent) => {
    event.preventDefault()
    const consumedValue = Number(consumed)
    if (consumed.trim() === '' || !Number.isFinite(consumedValue)) {
      setError('Enter a consumed amount.')
      return
    }

    let changes: { preparedAmount?: number; consumedAmount: number }
    if (isBreastmilk) {
      if (consumedValue < 0) {
        setError('Consumed amount must be 0 oz or greater.')
        return
      }
      changes = { consumedAmount: consumedValue }
    } else {
      const preparedValue = Number(prepared)
      if (prepared.trim() === '' || !Number.isFinite(preparedValue) || preparedValue <= 0) {
        setError('Prepared amount must be greater than 0 oz.')
        return
      }
      if (consumedValue < 0 || consumedValue > preparedValue) {
        setError('Consumed amount must be between 0 and the prepared amount.')
        return
      }
      changes = { preparedAmount: preparedValue, consumedAmount: consumedValue }
    }
    try {
      await editRecordAmounts(record.id, changes)
      setEditing(false)
      setError(null)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save changes. Please try again.')
    }
  }

  const handleDelete = async () => {
    if (deleting) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await removeRecord(record.id)
    } catch (err: unknown) {
      setDeleteError(err instanceof Error ? err.message : 'Could not delete record. Please try again.')
      setDeleting(false)
    }
  }

  if (editing) {
    return (
      <form
        onSubmit={handleSave}
        noValidate
        className="rounded-xl border border-sage/30 bg-ivory p-4"
        aria-label="Edit feeding"
      >
        <p className="text-xs">
          {isBreastmilk ? 'Started' : 'Prepared'}: {formatManilaDateTime(record.preparedAt)}
        </p>
        <p className="text-xs">
          {isBreastmilk ? 'Ended' : 'Consumed'}: {formatManilaDateTime(record.consumedAt!)}
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          {!isBreastmilk && (
            <label className="text-xs font-medium text-forest">
              Prepared amount (oz)
              <input
                type="number"
                step="any"
                value={prepared}
                onChange={(e) => setPrepared(e.target.value)}
                className="mt-1 block w-28 rounded-xl border border-sage/40 bg-card px-2 py-1.5 text-sm text-forest"
              />
            </label>
          )}
          <label className="text-xs font-medium text-forest">
            Consumed amount (oz)
            <input
              type="number"
              step="any"
              value={consumed}
              onChange={(e) => setConsumed(e.target.value)}
              className="mt-1 block w-28 rounded-xl border border-sage/40 bg-card px-2 py-1.5 text-sm text-forest"
            />
          </label>
        </div>
        {error && (
          <p role="alert" className="mt-2 text-xs font-medium text-coral-dark">
            {error}
          </p>
        )}
        <div className="mt-3 flex gap-2">
          <button
            type="submit"
            className="rounded-xl bg-sage px-4 py-1.5 text-sm font-semibold text-forest"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="rounded-xl bg-soft-sage px-4 py-1.5 text-sm font-medium text-forest"
          >
            Cancel
          </button>
        </div>
      </form>
    )
  }

  return (
    <article className="rounded-xl border border-sage/25 bg-ivory p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 text-sm">
          <div className="flex items-center gap-2">{typeBadge}</div>
          <p className="text-xs text-muted">
            {isBreastmilk ? 'Started' : 'Prepared'} {formatManilaDateTime(record.preparedAt)} ·{' '}
            {isBreastmilk ? 'Ended' : 'Consumed'} {formatManilaDateTime(record.consumedAt!)}
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-forest">
            {!isBreastmilk && record.preparedAmount !== null && (
              <span>
                Prepared <strong>{formatOz(record.preparedAmount)} oz</strong>
              </span>
            )}
            <span>
              Consumed <strong>{formatOz(record.consumedAmount ?? 0)} oz</strong>
            </span>
            {remaining !== null && (
              <span>
                Remaining <strong>{formatOz(remaining)} oz</strong>
              </span>
            )}
            <span>
              Duration <strong>{duration}</strong>
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {confirmingDelete ? (
            <>
              <span className="text-xs font-medium text-forest">Delete this record?</span>
              <button
                type="button"
                onClick={() => void handleDelete()}
                disabled={deleting}
                className="rounded-xl bg-coral px-3 py-1.5 text-sm font-semibold text-[#1f2a27] disabled:opacity-60"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                className="rounded-xl bg-soft-sage px-3 py-1.5 text-sm font-medium text-forest"
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={startEdit}
                aria-label="Edit feeding"
                title="Edit amounts"
                className="rounded-xl bg-powder p-2 text-forest transition hover:brightness-95"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                aria-label="Delete feeding"
                title="Delete record"
                className="rounded-xl bg-peach p-2 text-forest transition hover:brightness-95"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </>
          )}
        </div>
      </div>
      {deleteError && (
        <p role="alert" className="mt-2 text-xs font-medium text-coral-dark">
          {deleteError}
        </p>
      )}
    </article>
  )
}
