import type { FeedingRecord } from '../types/feeding'
import { db } from './db'
import {
  isValidConsumedAmount,
  isValidDateString,
  isValidPreparedAmount,
  parseFeedingRecord,
} from './validation'

/** Create and persist a new active formula feeding record starting now. */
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
    type: 'formula',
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

/** Start a breastmilk session with no prepared amount. */
export async function createActiveBreastmilk(now: Date = new Date()): Promise<FeedingRecord> {
  const iso = now.toISOString()
  const record: FeedingRecord = {
    id: crypto.randomUUID(),
    type: 'breastmilk',
    preparedAmount: null,
    consumedAmount: null,
    preparedAt: iso,
    consumedAt: null,
    status: 'active',
    createdAt: iso,
  }
  await db.records.add(record)
  return record
}

/** Complete a formula record at the given time; consumed defaults to prepared. */
export async function completeRecord(
  id: string,
  consumedAt: Date = new Date(),
): Promise<FeedingRecord> {
  const existing = await db.records.get(id)
  if (!existing) throw new Error('Feeding record not found.')
  if (existing.type !== 'formula') throw new Error('Only formula feedings use CONSUMED.')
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

/** End an active breastmilk session at the given time; awaits oz entry. */
export async function endBreastmilkRecord(
  id: string,
  endedAt: Date = new Date(),
): Promise<FeedingRecord> {
  const existing = await db.records.get(id)
  if (!existing) throw new Error('Feeding record not found.')
  if (existing.type !== 'breastmilk') throw new Error('Only breastmilk sessions can be ended here.')
  if (existing.status !== 'active') throw new Error('Breastmilk session is not active.')

  const updated: FeedingRecord = {
    ...existing,
    status: 'pending',
    consumedAt: endedAt.toISOString(),
    updatedAt: new Date().toISOString(),
  }
  const valid = parseFeedingRecord(updated)
  if (!valid) throw new Error('Invalid end time or record data.')
  await db.records.put(valid)
  return valid
}

/** Save the manually entered consumed oz for an ended breastmilk session. */
export async function completeBreastmilkRecord(
  id: string,
  consumedAmount: number,
): Promise<FeedingRecord> {
  const existing = await db.records.get(id)
  if (!existing) throw new Error('Feeding record not found.')
  if (existing.type !== 'breastmilk') throw new Error('Only breastmilk sessions accept manual oz.')
  if (existing.status !== 'pending') throw new Error('Breastmilk session has not ended yet.')
  if (!isValidConsumedAmount(consumedAmount)) {
    throw new Error('Consumed amount must be 0 oz or greater.')
  }

  const updated: FeedingRecord = {
    ...existing,
    status: 'completed',
    consumedAmount,
    updatedAt: new Date().toISOString(),
  }
  const valid = parseFeedingRecord(updated)
  if (!valid) throw new Error('Invalid amount or record data.')
  await db.records.put(valid)
  return valid
}

/** Edit the prepared (formula) and/or consumed amounts of a completed record. */
export async function updateRecordAmounts(
  id: string,
  changes: { preparedAmount?: number; consumedAmount?: number },
): Promise<FeedingRecord> {
  const existing = await db.records.get(id)
  if (!existing) throw new Error('Feeding record not found.')

  let updated: FeedingRecord
  if (existing.type === 'breastmilk') {
    if (changes.preparedAmount !== undefined) {
      throw new Error('Breastmilk sessions do not have a prepared amount.')
    }
    if (changes.consumedAmount !== undefined && existing.status !== 'completed') {
      throw new Error('Consumed amount can only be edited on completed records.')
    }
    if (changes.consumedAmount !== undefined && !isValidConsumedAmount(changes.consumedAmount)) {
      throw new Error('Consumed amount must be 0 oz or greater.')
    }
    updated = {
      ...existing,
      consumedAmount: changes.consumedAmount ?? existing.consumedAmount,
      updatedAt: new Date().toISOString(),
    }
  } else {
    if (changes.preparedAmount !== undefined && !isValidPreparedAmount(changes.preparedAmount)) {
      throw new Error('Prepared amount must be greater than 0 oz.')
    }
    if (changes.consumedAmount !== undefined && existing.status !== 'completed') {
      throw new Error('Consumed amount can only be edited on completed records.')
    }
    updated = {
      ...existing,
      preparedAmount: changes.preparedAmount ?? existing.preparedAmount,
      consumedAmount: changes.consumedAmount ?? existing.consumedAmount,
      updatedAt: new Date().toISOString(),
    }
    if (
      updated.status === 'completed' &&
      updated.consumedAmount !== null &&
      updated.preparedAmount !== null &&
      updated.consumedAmount > updated.preparedAmount
    ) {
      throw new Error('Consumed amount must be between 0 and the prepared amount.')
    }
  }

  const valid = parseFeedingRecord(updated)
  if (!valid) throw new Error('Invalid amount values.')
  await db.records.put(valid)
  return valid
}

/** Delete a feeding record by id, recording a tombstone so the delete can sync. */
export async function deleteRecord(id: string): Promise<void> {
  await db.transaction('rw', db.records, db.tombstones, async () => {
    await db.records.delete(id)
    await db.tombstones.put({ id, deletedAt: new Date().toISOString() })
  })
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
