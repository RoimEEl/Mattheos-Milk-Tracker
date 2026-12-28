import { useMemo, type ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useNow } from '../../hooks/useNow'
import {
  buildDailySeries,
  buildDistributionSeries,
  buildDurationSeries,
  buildWeeklySeries,
  getRecordsInPeriod,
  resolvePeriod,
  type PeriodSelection,
} from '../../lib/calculations'
import { useRecords } from '../../lib/recordStore'
import { formatShortDate, formatShortDateTime } from '../../lib/time'
import { SectionCard } from '../ui/SectionCard'

interface AnalyticsProps {
  period: PeriodSelection
}

const AXIS_TICK = { fill: '#82918B', fontSize: 12 }
const GRID_STROKE = '#E3EAE6'
const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '1px solid rgba(145,191,175,0.4)',
  fontSize: 12,
  color: '#354A45',
}

interface ChartCardProps {
  title: string
  empty: boolean
  children: ReactNode
}

function ChartCard({ title, empty, children }: ChartCardProps) {
  return (
    <div className="rounded-xl border border-sage/20 bg-ivory p-3 sm:p-4">
      <h3 className="mb-3 text-base font-bold">{title}</h3>
      {empty ? (
        <div className="flex h-56 items-center justify-center text-sm">
          No completed feedings in this period.
        </div>
      ) : (
        <div className="h-56 w-full">{children}</div>
      )}
    </div>
  )
}

/** Interactive charts for the selected period using real data only. */
export function Analytics({ period }: AnalyticsProps) {
  const records = useRecords()
  const now = useNow(60_000)

  const data = useMemo(() => {
    const resolved = resolvePeriod(period, records, now)
    if (!resolved) return null
    return {
      hasSessions: getRecordsInPeriod(records, resolved).length > 0,
      daily: buildDailySeries(records, resolved).map((p) => ({
        label: formatShortDate(p.date),
        oz: p.oz,
      })),
      weekly: buildWeeklySeries(records, resolved).map((p) => ({
        label: formatShortDate(p.weekStart),
        oz: p.oz,
      })),
      distribution: buildDistributionSeries(records, resolved),
      duration: buildDurationSeries(records, resolved).map((p) => ({
        label: formatShortDateTime(p.consumedAt),
        minutes: Number(p.minutes.toFixed(1)),
      })),
    }
  }, [records, period, now])

  const empty = !data || !data.hasSessions

  return (
    <SectionCard title="Analytics">
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Daily consumption (oz)" empty={empty}>
          {data && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.daily} title="Daily milk consumption in ounces">
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                <XAxis dataKey="label" tick={AXIS_TICK} tickMargin={8} interval="preserveStartEnd" />
                <YAxis tick={AXIS_TICK} width={36} allowDecimals />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value) => [`${value} oz`, 'Consumed']}
                />
                <Line
                  type="monotone"
                  dataKey="oz"
                  stroke="#91BFAF"
                  strokeWidth={3}
                  dot={{ r: 3, fill: '#354A45', strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Weekly consumption (oz)" empty={empty}>
          {data && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.weekly} title="Weekly milk consumption in ounces">
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                <XAxis dataKey="label" tick={AXIS_TICK} tickMargin={8} />
                <YAxis tick={AXIS_TICK} width={36} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value) => [`${value} oz`, 'Consumed']}
                />
                <Bar dataKey="oz" fill="#A9C9E8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Feeding distribution (oz by time of day)" empty={empty}>
          {data && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.distribution} title="Milk consumption by time of day">
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                <XAxis dataKey="label" tick={AXIS_TICK} tickMargin={8} />
                <YAxis tick={AXIS_TICK} width={36} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value) => [`${value} oz`, 'Consumed']}
                />
                <Bar dataKey="oz" fill="#E9DDF2" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Feeding duration trend (minutes)" empty={empty}>
          {data && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.duration} title="Feeding duration in minutes">
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                <XAxis dataKey="label" tick={AXIS_TICK} tickMargin={8} minTickGap={24} />
                <YAxis tick={AXIS_TICK} width={36} />
                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value) => [`${value} min`, 'Duration']}
                />
                <Line
                  type="monotone"
                  dataKey="minutes"
                  stroke="#F5D9C8"
                  strokeWidth={3}
                  dot={{ r: 3, fill: '#354A45', strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </SectionCard>
  )
}
