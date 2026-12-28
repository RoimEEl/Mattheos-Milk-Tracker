import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import {
  completeRecord,
  createActiveRecord,
  deleteRecord,
  getAllRecords,
  getActiveRecords,
  updateRecordAmounts,
} from './records'

describe('records CRUD', () => {
  beforeEach(async () => {
    await db.records.clear()
  })

  it('creates an active record with generated id and persisted timestamps', async () => {
    const now = new Date('2026-12-28T01:00:00.000Z')
    const record = await createActiveRecord(4.5, now)
    expect(record.id).toBeTruthy()
    expect(record).toMatchObject({
      preparedAmount: 4.5,
      consumedAmount: null,
      preparedAt: now.toISOString(),
      consumedAt: null,
      status: 'active',
      createdAt: now.toISOString(),
    })
    expect(await getAllRecords()).toEqual([record])
    expect(await getActiveRecords()).toHaveLength(1)
  })

  it('rejects invalid prepared amounts', async () => {
    await expect(createActiveRecord(0)).rejects.toThrow()
    await expect(createActiveRecord(-2)).rejects.toThrow()
    await expect(createActiveRecord(Number.NaN)).rejects.toThrow()
  })

  it('completes a record, defaulting consumed to prepared', async () => {
    const record = await createActiveRecord(5, new Date('2026-12-28T01:00:00.000Z'))
    const consumedAt = new Date('2026-12-28T01:45:00.000Z')
    const done = await completeRecord(record.id, consumedAt)
    expect(done.status).toBe('completed')
    expect(done.consumedAmount).toBe(5)
    expect(done.consumedAt).toBe(consumedAt.toISOString())
    expect(await getActiveRecords()).toHaveLength(0)
  })

  it('cannot complete an unknown or already completed record', async () => {
    await expect(completeRecord('missing')).rejects.toThrow()
    const record = await createActiveRecord(3)
    await completeRecord(record.id)
    await expect(completeRecord(record.id)).rejects.toThrow()
  })

  it('updates amounts and validates consumed against prepared', async () => {
    const record = await createActiveRecord(5)
    await completeRecord(record.id)
    const updated = await updateRecordAmounts(record.id, {
      preparedAmount: 6,
      consumedAmount: 4.5,
    })
    expect(updated.preparedAmount).toBe(6)
    expect(updated.consumedAmount).toBe(4.5)
    await expect(
      updateRecordAmounts(record.id, { consumedAmount: 7 }),
    ).rejects.toThrow()
    await expect(
      updateRecordAmounts(record.id, { preparedAmount: 0 }),
    ).rejects.toThrow()
  })

  it('deletes a record', async () => {
    const record = await createActiveRecord(2)
    await deleteRecord(record.id)
    expect(await getAllRecords()).toEqual([])
  })

  it('ignores corrupted records when reading', async () => {
    const good = await createActiveRecord(3)
    await db.records.put({ id: 'bad', preparedAmount: 'nope' } as never)
    expect(await getAllRecords()).toEqual([good])
  })
})
