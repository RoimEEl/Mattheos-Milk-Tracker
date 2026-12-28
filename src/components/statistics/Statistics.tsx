import { useMemo } from 'react'
import { useNow } from '../../hooks/useNow'
import { calculateStats, type PeriodSelection } from '../../lib/calculations'
import { formatOz } from '../../lib/format'
import { useRecords } from '../../lib/recordStore'
import { formatManilaDateTime, formatManilaTime } from '../../lib/time'
import { SectionCard } from '../ui/SectionCard'

interface StatisticsProps {
  period: PeriodSelection
}

interface StatCardProps {
  label: string
  value: string
  hint?: string
}

function StatCard({ label, value, hint }: StatCardProps) {
  return (
    <div className="rounded-xl bg-soft-sage p-4">
      <p className="text-xs font-medium">{label}</p>
      <p className="mt-2 font-heading text-lg font-bold text-forest sm:text-xl">{value}</p>
      {hint && <p className="mt-1 text-xs">{hint}</p>}
    </div>
  )
}

/** Statistic cards for the selected period; today's cards ignore the filter. */
export function Statistics({ period }: StatisticsProps) {
  const records = useRecords()
  const now = useNow(60_000)

  const stats = useMemo(() => calculateStats(records, period, now), [records, period, now])
  const hasCompleted = records.some((r) => r.status === 'completed')
  const latest = stats.latestFeeding

  return (
    <SectionCard title="Statistics">
      {!hasCompleted && <p className="mb-3 text-sm">No completed feedings yet.</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard
          label="Today's total"
          value={`${formatOz(stats.todayTotal)} oz`}
          hint="Always today, Asia/Manila"
        />
        <StatCard
          label="Daily average"
          value={`${formatOz(stats.dailyAverage)} oz/day`}
          hint={`${stats.days} day(s) in period`}
        />
        <StatCard
          label="Weekly average"
          value={`${formatOz(stats.weeklyAverage)} oz/week`}
          hint="Period days ÷ 7"
        />
        <StatCard
          label="Latest feeding"
          value={
            latest
              ? `${formatManilaTime(latest.consumedAt!)} · ${formatOz(latest.consumedAmount ?? 0)} oz`
              : '—'
          }
          hint={latest ? formatManilaDateTime(latest.consumedAt!) : 'No feedings in period'}
        />
        <StatCard
          label="Average per feeding"
          value={`${formatOz(stats.averagePerFeeding)} oz`}
          hint={`${stats.sessionCount} completed session(s)`}
        />
        <StatCard
          label="Today's completed sessions"
          value={String(stats.todayCount)}
          hint="Always today, Asia/Manila"
        />
      </div>
    </SectionCard>
  )
}
