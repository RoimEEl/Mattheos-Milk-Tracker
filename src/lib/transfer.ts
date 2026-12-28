import type { FeedingRecord } from '../types/feeding'
import { db } from './db'
import { parseFeedingRecord } from './validation'

const CSV_COLUMNS = [
  'id',
  'type',
  'status',
  'preparedAmount',
  'consumedAmount',
  'preparedAt',
  'consumedAt',
  'createdAt',
  'updatedAt',
] as const

export interface ImportResult {
  records: FeedingRecord[]
  errors: string[]
}

/** Serialize records as a versioned JSON export. */
export function exportJSON(records: FeedingRecord[]): string {
  return JSON.stringify(
    {
      app: 'mattheos-milk-tracker',
      version: 1,
      exportedAt: new Date().toISOString(),
      records,
    },
    null,
    2,
  )
}

const FORMULA_TRIGGER = /^[=+\-@\t\r]/

function csvEscape(value: string): string {
  // Prefix spreadsheet formula triggers with an apostrophe so CSV opens as text, not formulas.
  const safe = FORMULA_TRIGGER.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** Undo the export apostrophe guard when reading an imported cell back. */
function restoreCell(value: string): string {
  return value.startsWith("'") && FORMULA_TRIGGER.test(value.slice(1)) ? value.slice(1) : value
}

/** Serialize records as CSV with a header row. */
export function exportCSV(records: FeedingRecord[]): string {
  const lines = [CSV_COLUMNS.join(',')]
  for (const r of records) {
    const cells: Record<(typeof CSV_COLUMNS)[number], string> = {
      id: r.id,
      type: r.type,
      status: r.status,
      preparedAmount: r.preparedAmount === null ? '' : String(r.preparedAmount),
      consumedAmount: r.consumedAmount === null ? '' : String(r.consumedAmount),
      preparedAt: r.preparedAt,
      consumedAt: r.consumedAt ?? '',
      createdAt: r.createdAt,
      updatedAt: r.updatedAt ?? '',
    }
    lines.push(CSV_COLUMNS.map((c) => csvEscape(cells[c])).join(','))
  }
  return lines.join('\r\n')
}

function validateList(list: unknown[]): ImportResult {
  const records: FeedingRecord[] = []
  const errors: string[] = []
  list.forEach((item, i) => {
    const valid = parseFeedingRecord(item)
    if (valid) records.push(valid)
    else errors.push(`Record ${i + 1}: invalid feeding record.`)
  })
  return { records, errors }
}

/** Parse and validate a JSON export. Corrupted input returns errors, never throws. */
export function parseImportJSON(text: string): ImportResult {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return { records: [], errors: ['File is not valid JSON.'] }
  }
  const list = Array.isArray(data)
    ? data
    : typeof data === 'object' && data !== null && Array.isArray((data as { records?: unknown }).records)
      ? (data as { records: unknown[] }).records
      : null
  if (!list) return { records: [], errors: ['JSON does not contain a records list.'] }
  return validateList(list)
}

function parseCSVRows(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        cell += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else {
      cell += ch
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((r) => r.length > 1 || r[0] !== '')
}

function numberOrNull(value: string): number | null {
  if (value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function stringOrNull(value: string): string | null {
  return value === '' ? null : value
}

/** Parse and validate a CSV export. Corrupted input returns errors, never throws. */
export function parseImportCSV(text: string): ImportResult {
  const rows = parseCSVRows(text.replace(/^\uFEFF/, ''))
  if (rows.length === 0) return { records: [], errors: ['File is empty.'] }
  const header = rows[0]
  // `type` is optional so exports made before breastmilk support still import as formula.
  const missing = CSV_COLUMNS.filter((c) => c !== 'type' && !header.includes(c))
  if (missing.length > 0) {
    return { records: [], errors: [`Missing columns: ${missing.join(', ')}.`] }
  }
  const index = Object.fromEntries(header.map((c, i) => [c, i])) as Record<string, number>
  const rawList: unknown[] = []
  const errors: string[] = []
  rows.slice(1).forEach((row, i) => {
    if (row.length !== header.length) {
      errors.push(`Row ${i + 2}: wrong number of columns.`)
      return
    }
    const cell = (name: string) => (name in index ? (row[index[name]] ?? '') : '')
    rawList.push({
      id: restoreCell(cell('id')),
      type: cell('type') === '' ? 'formula' : cell('type'),
      status: cell('status'),
      preparedAmount: numberOrNull(cell('preparedAmount')),
      consumedAmount: numberOrNull(cell('consumedAmount')),
      preparedAt: cell('preparedAt'),
      consumedAt: stringOrNull(cell('consumedAt')),
      createdAt: cell('createdAt'),
      updatedAt: stringOrNull(cell('updatedAt')) ?? undefined,
    })
  })
  if (errors.length > 0) return { records: [], errors }
  return validateList(rawList)
}

/** Parse an import file, choosing JSON or CSV by filename or content. */
export function parseImport(text: string, filename?: string): ImportResult {
  const name = filename?.toLowerCase() ?? ''
  if (name.endsWith('.csv')) return parseImportCSV(text)
  if (name.endsWith('.json')) return parseImportJSON(text)
  const trimmed = text.trimStart()
  return trimmed.startsWith('{') || trimmed.startsWith('[')
    ? parseImportJSON(text)
    : parseImportCSV(text)
}

/** Validate an import file and save all records (merging by id) only if valid. */
export async function importRecords(
  text: string,
  filename?: string,
): Promise<{ imported: number }> {
  const format = filename?.toLowerCase().endsWith('.csv') ? 'csv' : filename?.toLowerCase().endsWith('.json') ? 'json' : undefined
  const result =
    format === 'csv'
      ? parseImportCSV(text)
      : format === 'json'
        ? parseImportJSON(text)
        : parseImport(text, filename)
  if (result.errors.length > 0) {
    throw new Error(result.errors.join(' '))
  }
  await db.records.bulkPut(result.records)
  return { imported: result.records.length }
}
