import type { FeedingRecord } from '../types/feeding'

/** True when the value is a non-empty string parseable as a date. */
export function isValidDateString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && !Number.isNaN(Date.parse(value))
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/** True when a prepared amount is a positive finite number of ounces. */
export function isValidPreparedAmount(value: unknown): value is number {
  return isFiniteNumber(value) && value > 0
}

/**
 * Validate and normalize a raw stored/imported object into a FeedingRecord.
 * Returns null when the object is corrupted or fails any rule.
 */
export function parseFeedingRecord(raw: unknown): FeedingRecord | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>

  if (typeof r.id !== 'string' || r.id.length === 0) return null
  if (!isValidPreparedAmount(r.preparedAmount)) return null
  if (!isValidDateString(r.preparedAt) || !isValidDateString(r.createdAt)) return null
  if (r.updatedAt !== undefined && !isValidDateString(r.updatedAt)) return null
  if (r.status !== 'active' && r.status !== 'completed') return null

  if (r.status === 'active') {
    if (r.consumedAmount !== null || r.consumedAt !== null) return null
  } else {
    if (!isFiniteNumber(r.consumedAmount)) return null
    if (r.consumedAmount < 0 || r.consumedAmount > r.preparedAmount) return null
    if (!isValidDateString(r.consumedAt)) return null
    if (Date.parse(r.consumedAt) < Date.parse(r.preparedAt)) return null
  }

  const toIso = (value: string) => new Date(value).toISOString()
  const record: FeedingRecord = {
    id: r.id,
    preparedAmount: r.preparedAmount,
    consumedAmount: r.consumedAmount as number | null,
    preparedAt: toIso(r.preparedAt),
    consumedAt: r.consumedAt === null ? null : toIso(r.consumedAt as string),
    status: r.status,
    createdAt: toIso(r.createdAt),
  }
  if (r.updatedAt !== undefined) record.updatedAt = toIso(r.updatedAt)
  return record
}
