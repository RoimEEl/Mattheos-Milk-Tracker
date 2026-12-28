import Dexie, { type Table } from 'dexie'
import type { FeedingRecord } from '../types/feeding'

/** IndexedDB database storing all feeding records. */
class MilkTrackerDB extends Dexie {
  records!: Table<FeedingRecord, string>

  constructor() {
    super('mattheos-milk-tracker')
    this.version(1).stores({
      records: 'id, status, preparedAt, consumedAt',
    })
  }
}

export const db = new MilkTrackerDB()
