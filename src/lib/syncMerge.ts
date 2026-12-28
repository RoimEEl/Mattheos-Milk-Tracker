import type { FeedingRecord, Tombstone } from '../types/feeding'
import { parseFeedingRecord } from './validation'

/** One row in the remote `feeding_records` table, with normalized ISO timestamp. */
export interface RemoteRow {
  id: string
  record: FeedingRecord | null
  updatedAt: string
  deleted: boolean
}

export interface MergeResult {
  /** Records to save locally (remote newer). */
  saveLocal: FeedingRecord[]
  /** Record ids to delete locally (remote deletion/newer state wins). */
  deleteLocal: string[]
  /** Rows to upsert remotely (local newer or new). */
  pushRows: RemoteRow[]
  /** Local tombstones superseded by remote state. */
  removeTombstones: string[]
}

/** Revision timestamp used for last-write-wins comparisons. */
export function recordRevision(record: FeedingRecord): string {
  return record.updatedAt ?? record.createdAt
}

function localRow(record: FeedingRecord): RemoteRow {
  return {
    id: record.id,
    record,
    updatedAt: recordRevision(record),
    deleted: false,
  }
}

function tombstoneRow(tombstone: Tombstone): RemoteRow {
  return {
    id: tombstone.id,
    record: null,
    updatedAt: tombstone.deletedAt,
    deleted: true,
  }
}

/** Last-write-wins merge between local records/tombstones and remote rows. */
export function mergeRecords(
  localRecords: FeedingRecord[],
  localTombstones: Tombstone[],
  remoteRows: RemoteRow[],
): MergeResult {
  const result: MergeResult = {
    saveLocal: [],
    deleteLocal: [],
    pushRows: [],
    removeTombstones: [],
  }
  const localById = new Map(localRecords.map((r) => [r.id, r]))
  const tombById = new Map(localTombstones.map((t) => [t.id, t]))
  const remoteById = new Map(remoteRows.map((r) => [r.id, r]))

  for (const local of localRecords) {
    const remote = remoteById.get(local.id)
    const localRev = Date.parse(recordRevision(local))

    if (!remote) {
      result.pushRows.push(localRow(local))
      continue
    }
    if (remote.deleted) {
      if (localRev > Date.parse(remote.updatedAt)) {
        result.pushRows.push(localRow(local))
      } else {
        result.deleteLocal.push(local.id)
      }
      continue
    }
    if (!remote.record) {
      result.pushRows.push(localRow(local))
      continue
    }

    const remoteRev = Date.parse(remote.updatedAt)
    if (remoteRev > localRev) {
      const parsed = parseFeedingRecord(remote.record)
      if (parsed && parsed.id === local.id) result.saveLocal.push(parsed)
    } else if (localRev > remoteRev) {
      result.pushRows.push(localRow(local))
    }
  }

  for (const tomb of localTombstones) {
    if (localById.has(tomb.id)) continue
    const remote = remoteById.get(tomb.id)
    const deletedAt = Date.parse(tomb.deletedAt)

    if (!remote) {
      result.pushRows.push(tombstoneRow(tomb))
    } else if (!remote.deleted) {
      if (Date.parse(remote.updatedAt) < deletedAt) {
        result.pushRows.push(tombstoneRow(tomb))
      } else {
        // Remote record was edited after local deletion; resurrect it locally.
        const parsed = remote.record ? parseFeedingRecord(remote.record) : null
        if (parsed && parsed.id === tomb.id) result.saveLocal.push(parsed)
        result.removeTombstones.push(tomb.id)
      }
    } else if (Date.parse(remote.updatedAt) < deletedAt) {
      result.pushRows.push(tombstoneRow(tomb))
    } else {
      result.removeTombstones.push(tomb.id)
    }
  }

  for (const remote of remoteRows) {
    if (localById.has(remote.id) || tombById.has(remote.id)) continue
    if (!remote.deleted && remote.record) {
      const parsed = parseFeedingRecord(remote.record)
      if (parsed && parsed.id === remote.id) result.saveLocal.push(parsed)
    }
  }

  return result
}
