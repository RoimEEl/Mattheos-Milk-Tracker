import { useSyncExternalStore } from 'react'
import type { FeedingRecord } from '../types/feeding'
import {
  completeBreastmilkRecord,
  completeRecord,
  createActiveBreastmilk,
  createActiveRecord,
  deleteRecord,
  endBreastmilkRecord,
  getAllRecords,
  updateRecordAmounts,
} from './records'
import { emitLocalChange } from './syncBus'
import { importRecords } from './transfer'

let records: FeedingRecord[] = []
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

/** Reload records from IndexedDB and notify subscribers. */
export async function refreshRecords(): Promise<void> {
  records = await getAllRecords()
  emit()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Subscribe to all valid feeding records. */
export function useRecords(): FeedingRecord[] {
  return useSyncExternalStore(subscribe, () => records)
}

async function refreshAndMarkChanged(): Promise<void> {
  await refreshRecords()
  emitLocalChange()
}

/** Prepare a new formula bottle and start its timer. */
export async function addPreparedRecord(preparedAmount: number): Promise<FeedingRecord> {
  const record = await createActiveRecord(preparedAmount)
  await refreshAndMarkChanged()
  return record
}

/** Mark a formula bottle as consumed at the given moment. */
export async function markConsumed(id: string, consumedAt: Date = new Date()): Promise<void> {
  await completeRecord(id, consumedAt)
  await refreshAndMarkChanged()
}

/** Begin a breastmilk session and start its timer. */
export async function beginBreastmilk(now: Date = new Date()): Promise<FeedingRecord> {
  const record = await createActiveBreastmilk(now)
  await refreshAndMarkChanged()
  return record
}

/** End an active breastmilk session at the given moment; awaits oz entry. */
export async function endBreastmilk(id: string, endedAt: Date = new Date()): Promise<void> {
  await endBreastmilkRecord(id, endedAt)
  await refreshAndMarkChanged()
}

/** Save the manually entered consumed oz for an ended breastmilk session. */
export async function completeBreastmilk(id: string, consumedAmount: number): Promise<void> {
  await completeBreastmilkRecord(id, consumedAmount)
  await refreshAndMarkChanged()
}

/** Edit prepared/consumed amounts of a record. */
export async function editRecordAmounts(
  id: string,
  changes: { preparedAmount?: number; consumedAmount?: number },
): Promise<void> {
  await updateRecordAmounts(id, changes)
  await refreshAndMarkChanged()
}

/** Delete a record. */
export async function removeRecord(id: string): Promise<void> {
  await deleteRecord(id)
  await refreshAndMarkChanged()
}

/** Import records from a JSON or CSV export file. */
export async function importRecordFile(text: string, filename: string): Promise<number> {
  const { imported } = await importRecords(text, filename)
  await refreshAndMarkChanged()
  return imported
}
