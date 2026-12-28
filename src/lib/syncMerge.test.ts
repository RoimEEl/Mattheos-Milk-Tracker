import { describe, expect, it } from 'vitest'
import type { FeedingRecord, Tombstone } from '../types/feeding'
import { mergeRecords, type RemoteRow } from './syncMerge'

const base: FeedingRecord = {
  id: 'r1',
  type: 'formula',
  preparedAmount: 4,
  consumedAmount: 4,
  preparedAt: '2026-12-28T01:00:00.000Z',
  consumedAt: '2026-12-28T01:30:00.000Z',
  status: 'completed',
  createdAt: '2026-12-28T01:00:00.000Z',
  updatedAt: '2026-12-28T01:30:00.000Z',
}

const remoteOf = (record: FeedingRecord): RemoteRow => ({
  id: record.id,
  record,
  updatedAt: record.updatedAt ?? record.createdAt,
  deleted: false,
})

describe('mergeRecords', () => {
  it('pushes new local records and saves remote-only records', () => {
    const remoteOnly = { ...base, id: 'r2' }
    const result = mergeRecords([base], [], [remoteOf(remoteOnly)])
    expect(result.pushRows).toEqual([{ ...remoteOf(base) }])
    expect(result.saveLocal).toEqual([remoteOnly])
    expect(result.deleteLocal).toEqual([])
  })

  it('applies last-write-wins in both directions', () => {
    const remoteNewer = { ...base, consumedAmount: 3, updatedAt: '2026-12-28T02:00:00.000Z' }
    const localWins = mergeRecords([base], [], [remoteOf(remoteNewer)])
    expect(localWins.saveLocal).toEqual([remoteNewer])
    expect(localWins.pushRows).toEqual([])

    const localNewer = { ...base, consumedAmount: 2, updatedAt: '2026-12-28T03:00:00.000Z' }
    const remoteOld = { ...base, updatedAt: '2026-12-28T01:30:00.000Z' }
    const remoteLoses = mergeRecords([localNewer], [], [remoteOf(remoteOld)])
    expect(remoteLoses.pushRows).toEqual([remoteOf(localNewer)])
    expect(remoteLoses.saveLocal).toEqual([])
  })

  it('does nothing when revisions match', () => {
    const result = mergeRecords([base], [], [remoteOf(base)])
    expect(result.pushRows).toEqual([])
    expect(result.saveLocal).toEqual([])
  })

  it('pushes local tombstones when remote is missing or older', () => {
    const tomb: Tombstone = { id: 'r1', deletedAt: '2026-12-28T05:00:00.000Z' }
    const missing = mergeRecords([], [tomb], [])
    expect(missing.pushRows).toEqual([
      { id: 'r1', record: null, updatedAt: tomb.deletedAt, deleted: true },
    ])

    const older = mergeRecords([], [tomb], [remoteOf(base)])
    expect(older.pushRows[0]).toMatchObject({ id: 'r1', deleted: true })
  })

  it('resurrects a remote record edited after a local delete', () => {
    const tomb: Tombstone = { id: 'r1', deletedAt: '2026-12-28T02:00:00.000Z' }
    const remote = { ...base, updatedAt: '2026-12-28T03:00:00.000Z' }
    const result = mergeRecords([], [tomb], [remoteOf(remote)])
    expect(result.saveLocal).toEqual([remote])
    expect(result.removeTombstones).toEqual(['r1'])
    expect(result.pushRows).toEqual([])
  })

  it('deletes locally when the remote tombstone is newer, and keeps a newer local edit', () => {
    const remoteDelete: RemoteRow = {
      id: 'r1',
      record: null,
      updatedAt: '2026-12-28T05:00:00.000Z',
      deleted: true,
    }
    const loses = mergeRecords([base], [], [remoteDelete])
    expect(loses.deleteLocal).toEqual(['r1'])

    const localNewer = { ...base, updatedAt: '2026-12-28T06:00:00.000Z' }
    const wins = mergeRecords([localNewer], [], [remoteDelete])
    expect(wins.pushRows).toEqual([remoteOf(localNewer)])
    expect(wins.deleteLocal).toEqual([])
  })

  it('cleans up tombstones when remote already has the same or newer deletion', () => {
    const tomb: Tombstone = { id: 'r1', deletedAt: '2026-12-28T02:00:00.000Z' }
    const remoteDelete: RemoteRow = {
      id: 'r1',
      record: null,
      updatedAt: '2026-12-28T02:00:00.000Z',
      deleted: true,
    }
    const result = mergeRecords([], [tomb], [remoteDelete])
    expect(result.removeTombstones).toEqual(['r1'])
    expect(result.pushRows).toEqual([])
  })

  it('ignores invalid remote records', () => {
    const bad: RemoteRow = {
      id: 'bad',
      record: { id: 'bad', preparedAmount: -1 } as unknown as FeedingRecord,
      updatedAt: base.updatedAt!,
      deleted: false,
    }
    const result = mergeRecords([], [], [bad])
    expect(result.saveLocal).toEqual([])
  })
})
