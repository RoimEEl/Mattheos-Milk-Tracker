import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db'
import { completeRecord, createActiveRecord, getAllRecords } from './records'
import {
  exportCSV,
  exportJSON,
  importRecords,
  parseImport,
  parseImportCSV,
  parseImportJSON,
} from './transfer'
import type { FeedingRecord } from '../types/feeding'

const sample: FeedingRecord[] = [
  {
    id: 'c1',
    preparedAmount: 4,
    consumedAmount: 3.5,
    preparedAt: '2026-12-28T01:00:00.000Z',
    consumedAt: '2026-12-28T01:30:00.000Z',
    status: 'completed',
    createdAt: '2026-12-28T01:00:00.000Z',
    updatedAt: '2026-12-28T01:31:00.000Z',
  },
  {
    id: 'a1',
    preparedAmount: 2.25,
    consumedAmount: null,
    preparedAt: '2026-12-28T02:00:00.000Z',
    consumedAt: null,
    status: 'active',
    createdAt: '2026-12-28T02:00:00.000Z',
  },
]

describe('JSON export/import', () => {
  it('round-trips records through an export envelope', () => {
    const text = exportJSON(sample)
    const parsed = JSON.parse(text)
    expect(parsed.version).toBe(1)
    expect(parsed.records).toHaveLength(2)
    expect(parseImportJSON(text).records).toEqual(sample)
  })

  it('reports corrupted JSON without throwing', () => {
    const result = parseImportJSON('{not json')
    expect(result.errors.length).toBeGreaterThan(0)
    expect(result.records).toEqual([])
  })

  it('rejects envelopes containing invalid records', () => {
    const text = JSON.stringify({
      version: 1,
      records: [sample[0], { ...sample[0], id: 'bad', consumedAmount: 99 }],
    })
    const result = parseImportJSON(text)
    expect(result.records).toEqual([sample[0]])
    expect(result.errors).toHaveLength(1)
  })
})

describe('CSV export/import', () => {
  it('round-trips records through CSV', () => {
    const csv = exportCSV(sample)
    const result = parseImportCSV(csv)
    expect(result.errors).toEqual([])
    expect(result.records).toEqual(sample)
  })

  it('quotes fields containing commas or quotes', () => {
    const tricky = [{ ...sample[0], id: 'a,"b"' }]
    const csv = exportCSV(tricky)
    expect(csv).toContain('"a,""b"""')
    expect(parseImportCSV(csv).records).toEqual(tricky)
  })

  it('reports invalid rows', () => {
    const csv = exportCSV(sample)
    const broken = csv.replace('3.5', '9.9')
    const result = parseImportCSV(broken)
    expect(result.records).toEqual([sample[1]])
    expect(result.errors).toHaveLength(1)
  })

  it('detects format from filename', () => {
    expect(parseImport(exportJSON(sample), 'backup.json').records).toEqual(sample)
    expect(parseImport(exportCSV(sample), 'backup.csv').records).toEqual(sample)
  })
})

describe('importRecords', () => {
  beforeEach(async () => {
    await db.records.clear()
  })

  it('validates everything before saving anything', async () => {
    const text = JSON.stringify({
      version: 1,
      records: [sample[0], { ...sample[0], id: '', preparedAmount: -1 }],
    })
    await expect(importRecords(text, 'json')).rejects.toThrow()
    expect(await getAllRecords()).toEqual([])
  })

  it('saves valid records and merges by id', async () => {
    const active = await createActiveRecord(5)
    await completeRecord(active.id)
    const result = await importRecords(exportJSON(sample), 'json')
    expect(result.imported).toBe(2)
    const all = await getAllRecords()
    expect(all.map((r) => r.id).sort()).toEqual([active.id, 'a1', 'c1'].sort())
  })
})
