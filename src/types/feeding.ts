/** Status of a feeding record. Pending applies to ended breastmilk awaiting oz entry. */
export type FeedingStatus = 'active' | 'pending' | 'completed'

/** Feeding type: a prepared formula bottle or a breastmilk session. */
export type FeedingType = 'formula' | 'breastmilk'

/**
 * A feeding record. Formula records have a prepared amount; breastmilk records
 * store the session start in preparedAt and have preparedAmount = null.
 */
export interface FeedingRecord {
  id: string
  type: FeedingType
  preparedAmount: number | null
  consumedAmount: number | null
  preparedAt: string
  consumedAt: string | null
  status: FeedingStatus
  createdAt: string
  updatedAt?: string
}

/** Local marker for a deleted record so deletions propagate during sync. */
export interface Tombstone {
  id: string
  deletedAt: string
}
