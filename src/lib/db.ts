import Dexie, { type Table } from 'dexie'
import type { FeedingRecord, Tombstone } from '../types/feeding'

/** IndexedDB database storing all feeding records and local delete tombstones. */
class MilkTrackerDB extends Dexie {
  records!: Table<FeedingRecord, string>
  tombstones!: Table<Tombstone, string>

  constructor() {
    super('mattheos-milk-tracker')
    this.version(1).stores({
      records: 'id, status, preparedAt, consumedAt',
    })
    this.version(2).stores({
      records: 'id, status, preparedAt, consumedAt',
      tombstones: 'id',
    })
  }
}

export const db = new MilkTrackerDB()
