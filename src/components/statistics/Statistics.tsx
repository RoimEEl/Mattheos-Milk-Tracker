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

  const days = stats.days
  const formulaDaily = days > 0 ? stats.formulaTotal / days : 0
  const breastmilkDaily = days > 0 ? stats.breastmilkTotal / days : 0
  const formulaWeekly = days > 0 ? stats.formulaTotal / (days / 7) : 0
  const breastmilkWeekly = days > 0 ? stats.breastmilkTotal / (days / 7) : 0
  const formulaPerFeeding =
    stats.formulaSessions > 0 ? stats.formulaTotal / stats.formulaSessions : 0
  const breastmilkPerFeeding =
    stats.breastmilkSessions > 0 ? stats.breastmilkTotal / stats.breastmilkSessions : 0

  return (
    <SectionCard title="Statistics">
      {!hasCompleted && <p className="mb-3 text-sm">No completed feedings yet.</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard
          label="Today's total"
          value={`${formatOz(stats.todayTotal)} oz`}
          hint={`${formatOz(stats.todayFormulaTotal)} oz formula · ${formatOz(stats.todayBreastmilkTotal)} oz breastmilk`}
        />
        <StatCard
          label="Daily average"
          value={`${formatOz(stats.dailyAverage)} oz/day`}
          hint={`${formatOz(formulaDaily)} oz/day formula · ${formatOz(breastmilkDaily)} oz/day breastmilk`}
        />
        <StatCard
          label="Weekly average"
          value={`${formatOz(stats.weeklyAverage)} oz/week`}
          hint={`${formatOz(formulaWeekly)} oz/week formula · ${formatOz(breastmilkWeekly)} oz/week breastmilk`}
        />
        <StatCard
          label="Latest feeding"
          value={
            latest
              ? `${formatManilaTime(latest.consumedAt!)} · ${formatOz(latest.consumedAmount ?? 0)} oz`
              : '—'
          }
          hint={
            latest
              ? `${latest.type === 'breastmilk' ? 'Breastmilk' : 'Formula'} · ${formatManilaDateTime(latest.consumedAt!)}`
              : 'No feedings in period'
          }
        />
        <StatCard
          label="Average per feeding"
          value={`${formatOz(stats.averagePerFeeding)} oz`}
          hint={`${formatOz(formulaPerFeeding)} oz formula · ${formatOz(breastmilkPerFeeding)} oz breastmilk`}
        />
        <StatCard
          label="Today's completed sessions"
          value={String(stats.todayCount)}
          hint={`${stats.todayFormulaCount} formula · ${stats.todayBreastmilkCount} breastmilk`}
        />
      </div>
    </SectionCard>
  )
}
