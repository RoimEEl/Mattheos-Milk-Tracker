import type { FeedingRecord } from '../types/feeding'
import { db } from './db'
import { isValidDateString, isValidPreparedAmount, parseFeedingRecord } from './validation'

/** Create and persist a new active feeding record starting now. */
export async function createActiveRecord(
  preparedAmount: number,
  now: Date = new Date(),
): Promise<FeedingRecord> {
  if (!isValidPreparedAmount(preparedAmount)) {
    throw new Error('Prepared amount must be greater than 0 oz.')
  }
  const iso = now.toISOString()
  const record: FeedingRecord = {
    id: crypto.randomUUID(),
    preparedAmount,
    consumedAmount: null,
    preparedAt: iso,
    consumedAt: null,
    status: 'active',
    createdAt: iso,
  }
  await db.records.add(record)
  return record
}

/** Complete an active record at the given time; consumed defaults to prepared. */
export async function completeRecord(
  id: string,
  consumedAt: Date = new Date(),
): Promise<FeedingRecord> {
  const existing = await db.records.get(id)
  if (!existing) throw new Error('Feeding record not found.')
  if (existing.status !== 'active') throw new Error('Feeding record is already completed.')

  const updated: FeedingRecord = {
    ...existing,
    status: 'completed',
    consumedAmount: existing.preparedAmount,
    consumedAt: consumedAt.toISOString(),
    updatedAt: new Date().toISOString(),
  }
  const valid = parseFeedingRecord(updated)
  if (!valid) throw new Error('Invalid completion time or record data.')
  await db.records.put(valid)
  return valid
}

/** Edit the prepared and/or consumed amounts of a record. */
export async function updateRecordAmounts(
  id: string,
  changes: { preparedAmount?: number; consumedAmount?: number },
): Promise<FeedingRecord> {
  const existing = await db.records.get(id)
  if (!existing) throw new Error('Feeding record not found.')

  if (changes.preparedAmount !== undefined && !isValidPreparedAmount(changes.preparedAmount)) {
    throw new Error('Prepared amount must be greater than 0 oz.')
  }
  if (changes.consumedAmount !== undefined && existing.status !== 'completed') {
    throw new Error('Consumed amount can only be edited on completed records.')
  }

  const updated: FeedingRecord = {
    ...existing,
    preparedAmount: changes.preparedAmount ?? existing.preparedAmount,
    consumedAmount: changes.consumedAmount ?? existing.consumedAmount,
    updatedAt: new Date().toISOString(),
  }
  if (
    updated.status === 'completed' &&
    updated.consumedAmount !== null &&
    updated.consumedAmount > updated.preparedAmount
  ) {
    throw new Error('Consumed amount must be between 0 and the prepared amount.')
  }
  const valid = parseFeedingRecord(updated)
  if (!valid) throw new Error('Invalid amount values.')
  await db.records.put(valid)
  return valid
}

/** Delete a feeding record by id. */
export async function deleteRecord(id: string): Promise<void> {
  await db.records.delete(id)
}

/** Load all valid records; corrupted stored entries are ignored. */
export async function getAllRecords(): Promise<FeedingRecord[]> {
  let raw: unknown[]
  try {
    raw = await db.records.toArray()
  } catch {
    return []
  }
  return raw.map(parseFeedingRecord).filter((r): r is FeedingRecord => r !== null)
}

/** Load only records that are still active (unconsumed). */
export async function getActiveRecords(): Promise<FeedingRecord[]> {
  const all = await getAllRecords()
  return all.filter((r) => r.status === 'active')
}

/** True when a timestamp string is valid (re-exported for UI validation). */
export { isValidDateString, isValidPreparedAmount }
