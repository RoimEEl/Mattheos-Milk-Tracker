import { useMemo } from 'react'
import { useNow } from '../../hooks/useNow'
import {
  manilaDateKey,
  resolvePeriod,
  type PeriodSelection,
  isConsumedInPeriod,
} from '../../lib/calculations'
import { useRecords } from '../../lib/recordStore'
import { formatOz } from '../../lib/format'
import { formatDateKey } from '../../lib/time'
import type { FeedingRecord } from '../../types/feeding'
import { SectionCard } from '../ui/SectionCard'
import { HistoryItem } from './HistoryItem'

interface HistoryProps {
  period: PeriodSelection
}

interface DayGroup {
  dateKey: string
  total: number
  records: FeedingRecord[]
}

/** Completed records filtered by period, newest first, grouped by consumption date. */
export function History({ period }: HistoryProps) {
  const records = useRecords()
  const now = useNow(60_000)

  const groups = useMemo(() => {
    const resolved = resolvePeriod(period, records, now)
    if (!resolved) return []
    const completed = records
      .filter((r) => isConsumedInPeriod(r, resolved))
      .sort((a, b) => Date.parse(b.consumedAt!) - Date.parse(a.consumedAt!))

    const byDay = new Map<string, DayGroup>()
    for (const record of completed) {
      const key = manilaDateKey(record.consumedAt!)
      const group = byDay.get(key) ?? { dateKey: key, total: 0, records: [] }
      group.records.push(record)
      group.total += record.consumedAmount ?? 0
      byDay.set(key, group)
    }
    return [...byDay.values()].sort((a, b) => b.dateKey.localeCompare(a.dateKey))
  }, [records, period, now])

  const hasCompleted = records.some((r) => r.status === 'completed')

  return (
    <SectionCard title="History">
      {groups.length === 0 ? (
        <p className="text-sm">
          {hasCompleted
            ? 'No completed feedings in this period.'
            : 'Completed feedings will appear here.'}
        </p>
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <div key={group.dateKey}>
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h3 className="text-base font-bold">{formatDateKey(group.dateKey)}</h3>
                <span className="text-sm font-semibold text-forest">
                  {formatOz(group.total)} oz total
                </span>
              </div>
              <div className="space-y-2">
                {group.records.map((record) => (
                  <HistoryItem key={record.id} record={record} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  )
}
