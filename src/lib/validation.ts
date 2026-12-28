import type { FeedingRecord, FeedingStatus, FeedingType } from '../types/feeding'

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

/** True when a manually entered consumed amount is a finite number ≥ 0 oz. */
export function isValidConsumedAmount(value: unknown): value is number {
  return isFiniteNumber(value) && value >= 0
}

/**
 * Validate and normalize a raw stored/imported object into a FeedingRecord.
 * Missing type defaults to formula. Returns null when corrupted or invalid.
 */
export function parseFeedingRecord(raw: unknown): FeedingRecord | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>

  if (typeof r.id !== 'string' || r.id.length === 0) return null
  if (!isValidDateString(r.preparedAt) || !isValidDateString(r.createdAt)) return null
  if (r.updatedAt !== undefined && !isValidDateString(r.updatedAt)) return null

  let type: FeedingType
  if (r.type === undefined || r.type === 'formula') type = 'formula'
  else if (r.type === 'breastmilk') type = 'breastmilk'
  else return null

  const status = r.status
  if (status !== 'active' && status !== 'pending' && status !== 'completed') return null

  const preparedMs = Date.parse(r.preparedAt)

  if (type === 'formula') {
    if (!isValidPreparedAmount(r.preparedAmount)) return null
    if (status === 'pending') return null
    if (status === 'active') {
      if (r.consumedAmount !== null || r.consumedAt !== null) return null
    } else {
      if (!isFiniteNumber(r.consumedAmount)) return null
      if (r.consumedAmount < 0 || r.consumedAmount > r.preparedAmount) return null
      if (!isValidDateString(r.consumedAt) || Date.parse(r.consumedAt) < preparedMs) return null
    }
  } else {
    if (r.preparedAmount !== null) return null
    if (status === 'active') {
      if (r.consumedAmount !== null || r.consumedAt !== null) return null
    } else if (status === 'pending') {
      if (r.consumedAmount !== null) return null
      if (!isValidDateString(r.consumedAt) || Date.parse(r.consumedAt) < preparedMs) return null
    } else {
      if (!isValidConsumedAmount(r.consumedAmount)) return null
      if (!isValidDateString(r.consumedAt) || Date.parse(r.consumedAt) < preparedMs) return null
    }
  }

  const toIso = (value: string) => new Date(value).toISOString()
  const record: FeedingRecord = {
    id: r.id,
    type,
    preparedAmount: type === 'formula' ? (r.preparedAmount as number) : null,
    consumedAmount: r.consumedAmount === null ? null : (r.consumedAmount as number),
    preparedAt: toIso(r.preparedAt),
    consumedAt: r.consumedAt === null ? null : toIso(r.consumedAt as string),
    status: status as FeedingStatus,
    createdAt: toIso(r.createdAt),
  }
  if (r.updatedAt !== undefined) record.updatedAt = toIso(r.updatedAt)
  return record
}
