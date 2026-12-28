import type { FeedingRecord } from '../types/feeding'

/** Fixed app timezone: Asia/Manila is UTC+8 year-round (no DST). */
const MANILA_OFFSET_MS = 8 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

const pad = (n: number) => String(n).padStart(2, '0')

/** Local calendar date key (YYYY-MM-DD) of an instant in Asia/Manila. */
export function manilaDateKey(iso: string): string {
  const d = new Date(Date.parse(iso) + MANILA_OFFSET_MS)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

/** Local hour (0–23) of an instant in Asia/Manila. */
export function manilaHour(iso: string): number {
  return new Date(Date.parse(iso) + MANILA_OFFSET_MS).getUTCHours()
}

/** Today's date key in Asia/Manila. */
export function todayDateKey(now: Date = new Date()): string {
  return manilaDateKey(now.toISOString())
}

function keyToUtcMs(key: string): number {
  const [y, m, d] = key.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

function utcMsToKey(ms: number): string {
  const d = new Date(ms)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

/** Shift a date key by whole days. */
export function addDaysToKey(key: string, delta: number): string {
  return utcMsToKey(keyToUtcMs(key) + delta * DAY_MS)
}

/** Inclusive number of calendar days between two date keys. */
function inclusiveDays(start: string, end: string): number {
  return Math.round((keyToUtcMs(end) - keyToUtcMs(start)) / DAY_MS) + 1
}

/** Monday date key of the week containing the given date key. */
export function weekStartKey(key: string): string {
  const dow = new Date(keyToUtcMs(key)).getUTCDay() // 0 = Sunday
  return addDaysToKey(key, -((dow + 6) % 7))
}

export type PeriodPreset = '7d' | '30d' | '90d' | 'all' | 'custom'

export interface PeriodSelection {
  preset: PeriodPreset
  /** Custom start date key (inclusive). */
  start?: string
  /** Custom end date key (inclusive). */
  end?: string
}

export interface ResolvedPeriod {
  start: string
  end: string
  days: number
}

const PRESET_DAYS: Record<Exclude<PeriodPreset, 'all' | 'custom'>, number> = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
}

function isCompleted(record: FeedingRecord): record is FeedingRecord & { consumedAt: string } {
  return record.status === 'completed' && record.consumedAt !== null
}

/** Resolve a period selection to concrete inclusive date keys. Null when empty/invalid. */
export function resolvePeriod(
  selection: PeriodSelection,
  records: FeedingRecord[],
  now: Date = new Date(),
): ResolvedPeriod | null {
  const today = todayDateKey(now)

  if (selection.preset === 'custom') {
    if (!selection.start || !selection.end) return null
    if (selection.start > selection.end) return null
    return {
      start: selection.start,
      end: selection.end,
      days: inclusiveDays(selection.start, selection.end),
    }
  }

  if (selection.preset === 'all') {
    const completed = records.filter(isCompleted)
    if (completed.length === 0) return null
    const earliest = completed.map((r) => manilaDateKey(r.consumedAt)).sort()[0]
    const latest = completed.map((r) => manilaDateKey(r.consumedAt)).sort().at(-1)!
    const end = latest > today ? latest : today
    return { start: earliest, end, days: inclusiveDays(earliest, end) }
  }

  const days = PRESET_DAYS[selection.preset]
  return { start: addDaysToKey(today, -(days - 1)), end: today, days }
}

/** True when the record's Manila consumption date falls inside the period. */
export function isConsumedInPeriod(
  record: FeedingRecord,
  period: ResolvedPeriod,
): record is FeedingRecord & { consumedAt: string } {
  if (!isCompleted(record)) return false
  const key = manilaDateKey(record.consumedAt)
  return key >= period.start && key <= period.end
}

/** Completed records within the period, excluding active records. */
export function getRecordsInPeriod(
  records: FeedingRecord[],
  period: ResolvedPeriod,
): FeedingRecord[] {
  return records.filter((r) => isConsumedInPeriod(r, period))
}

export interface PeriodStats {
  total: number
  days: number
  dailyAverage: number
  weeklyAverage: number
  sessionCount: number
  averagePerFeeding: number
  latestFeeding: FeedingRecord | null
  todayTotal: number
  todayCount: number
}

/** Compute all statistics cards for a period. Today cards ignore the period. */
export function calculateStats(
  records: FeedingRecord[],
  selection: PeriodSelection,
  now: Date = new Date(),
): PeriodStats {
  const completed = records.filter(isCompleted)
  const period = resolvePeriod(selection, records, now)
  const inPeriod = period ? completed.filter((r) => isConsumedInPeriod(r, period)) : []
  const days = period?.days ?? 0

  const total = inPeriod.reduce((sum, r) => sum + (r.consumedAmount ?? 0), 0)
  const sessionCount = inPeriod.length
  const today = todayDateKey(now)
  const todays = completed.filter((r) => manilaDateKey(r.consumedAt) === today)
  const latestFeeding =
    inPeriod.length > 0
      ? inPeriod.reduce((a, b) => (b.consumedAt > a.consumedAt ? b : a))
      : null

  return {
    total,
    days,
    dailyAverage: days > 0 ? total / days : 0,
    weeklyAverage: days > 0 ? total / (days / 7) : 0,
    sessionCount,
    averagePerFeeding: sessionCount > 0 ? total / sessionCount : 0,
    latestFeeding,
    todayTotal: todays.reduce((sum, r) => sum + (r.consumedAmount ?? 0), 0),
    todayCount: todays.length,
  }
}

export interface DailyPoint {
  date: string
  oz: number
}

/** Map of Manila date key to consumed oz for completed records. */
function dailyTotals(records: FeedingRecord[]): Map<string, number> {
  const totals = new Map<string, number>()
  for (const r of records) {
    if (!isCompleted(r)) continue
    const key = manilaDateKey(r.consumedAt)
    totals.set(key, (totals.get(key) ?? 0) + (r.consumedAmount ?? 0))
  }
  return totals
}

/** Daily consumption points for every calendar day in the period (empty days = 0). */
export function buildDailySeries(records: FeedingRecord[], period: ResolvedPeriod): DailyPoint[] {
  const totals = dailyTotals(records)
  const points: DailyPoint[] = []
  for (let i = 0; i < period.days; i++) {
    const date = addDaysToKey(period.start, i)
    points.push({ date, oz: totals.get(date) ?? 0 })
  }
  return points
}

export interface WeeklyPoint {
  weekStart: string
  oz: number
}

/** Weekly consumption grouped by Monday-start weeks for the period. */
export function buildWeeklySeries(records: FeedingRecord[], period: ResolvedPeriod): WeeklyPoint[] {
  const totals = dailyTotals(records)
  const byWeek = new Map<string, number>()
  for (let i = 0; i < period.days; i++) {
    const date = addDaysToKey(period.start, i)
    const wk = weekStartKey(date)
    byWeek.set(wk, (byWeek.get(wk) ?? 0) + (totals.get(date) ?? 0))
  }
  return [...byWeek.entries()].map(([weekStart, oz]) => ({ weekStart, oz }))
}

export interface DistributionPoint {
  label: string
  oz: number
}

/** Consumption by 3-hour blocks of the Manila day (8 buckets covering 00–24). */
export function buildDistributionSeries(
  records: FeedingRecord[],
  period: ResolvedPeriod,
): DistributionPoint[] {
  const buckets = Array.from({ length: 8 }, (_, i) => ({
    label: `${pad(i * 3)}–${pad(i * 3 + 3)}`,
    oz: 0,
  }))
  for (const r of getRecordsInPeriod(records, period)) {
    if (!isCompleted(r)) continue
    const index = Math.floor(manilaHour(r.consumedAt) / 3)
    buckets[index].oz += r.consumedAmount ?? 0
  }
  return buckets
}

export interface DurationPoint {
  id: string
  consumedAt: string
  minutes: number
}

/** Completed session durations in minutes, oldest first. */
export function buildDurationSeries(
  records: FeedingRecord[],
  period: ResolvedPeriod,
): DurationPoint[] {
  return getRecordsInPeriod(records, period)
    .filter(isCompleted)
    .sort((a, b) => a.consumedAt.localeCompare(b.consumedAt))
    .map((r) => ({
      id: r.id,
      consumedAt: r.consumedAt,
      minutes: (Date.parse(r.consumedAt) - Date.parse(r.preparedAt)) / 60000,
    }))
}

/** Remaining milk in ounces for a record. */
export function remainingOz(record: FeedingRecord): number {
  return record.preparedAmount - (record.consumedAmount ?? 0)
}

/** Elapsed duration in minutes; completed uses consumedAt, active uses now. */
export function durationMinutes(record: FeedingRecord, now: Date = new Date()): number {
  const end = record.consumedAt ? Date.parse(record.consumedAt) : now.getTime()
  return Math.max(0, (end - Date.parse(record.preparedAt)) / 60000)
}
