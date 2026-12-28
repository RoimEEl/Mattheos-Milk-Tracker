import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import {
  completeBreastmilkRecord,
  completeRecord,
  createActiveBreastmilk,
  createActiveRecord,
  deleteRecord,
  endBreastmilkRecord,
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

  it('runs the breastmilk lifecycle: begin, end, enter oz', async () => {
    const started = new Date('2026-12-28T01:00:00.000Z')
    const ended = new Date('2026-12-28T01:20:00.000Z')
    const active = await createActiveBreastmilk(started)
    expect(active).toMatchObject({
      type: 'breastmilk',
      preparedAmount: null,
      consumedAmount: null,
      preparedAt: started.toISOString(),
      status: 'active',
    })

    const pending = await endBreastmilkRecord(active.id, ended)
    expect(pending.status).toBe('pending')
    expect(pending.consumedAt).toBe(ended.toISOString())
    expect(pending.consumedAmount).toBeNull()
    expect(await getActiveRecords()).toHaveLength(0)

    const done = await completeBreastmilkRecord(active.id, 3.25)
    expect(done.status).toBe('completed')
    expect(done.consumedAmount).toBe(3.25)
  })

  it('validates breastmilk transitions', async () => {
    const bm = await createActiveBreastmilk(new Date('2026-12-28T01:00:00.000Z'))
    await expect(completeBreastmilkRecord(bm.id, 2)).rejects.toThrow()
    await expect(completeRecord(bm.id)).rejects.toThrow()
    await endBreastmilkRecord(bm.id, new Date('2026-12-28T01:10:00.000Z'))
    await expect(endBreastmilkRecord(bm.id)).rejects.toThrow()
    await expect(completeBreastmilkRecord(bm.id, -1)).rejects.toThrow()
    const formula = await createActiveRecord(4)
    await expect(endBreastmilkRecord(formula.id)).rejects.toThrow()
  })

  it('edits only consumed amount for breastmilk records', async () => {
    const bm = await createActiveBreastmilk(new Date('2026-12-28T01:00:00.000Z'))
    await endBreastmilkRecord(bm.id, new Date('2026-12-28T01:10:00.000Z'))
    await completeBreastmilkRecord(bm.id, 2)
    const updated = await updateRecordAmounts(bm.id, { consumedAmount: 4.5 })
    expect(updated.consumedAmount).toBe(4.5)
    await expect(updateRecordAmounts(bm.id, { preparedAmount: 4 })).rejects.toThrow()
    await expect(updateRecordAmounts(bm.id, { consumedAmount: -1 })).rejects.toThrow()
  })

  it('ignores corrupted records when reading', async () => {
    const good = await createActiveRecord(3)
    await db.records.put({ id: 'bad', preparedAmount: 'nope' } as never)
    expect(await getAllRecords()).toEqual([good])
  })
})
