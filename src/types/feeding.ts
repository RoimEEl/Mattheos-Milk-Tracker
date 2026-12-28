/** Status of a feeding record. */
export type FeedingStatus = 'active' | 'completed'

/** A prepared bottle, either still active or completed (consumed). */
export interface FeedingRecord {
  id: string
  preparedAmount: number
  consumedAmount: number | null
  preparedAt: string
  consumedAt: string | null
  status: FeedingStatus
  createdAt: string
  updatedAt?: string
}
