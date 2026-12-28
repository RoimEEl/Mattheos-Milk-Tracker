import { useMemo, type ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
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

const FORMULA_COLORS = {
  daily: '#91BFAF',
  weekly: '#A9C9E8',
  distribution: '#E9DDF2',
  duration: '#F5D9C8',
}
const BREASTMILK_COLOR = '#E8B4C0'

const AXIS_TICK = { fill: '#82918B', fontSize: 12 }
const GRID_STROKE = '#E3EAE6'
const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '1px solid rgba(145,191,175,0.4)',
  fontSize: 12,
  color: '#354A45',
}
const LEGEND_STYLE = { fontSize: 12, color: '#354A45' }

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

const ozTooltip = (value: unknown, name: unknown) => [`${value} oz`, String(name)]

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
        Formula: p.formula,
        Breastmilk: p.breastmilk,
      })),
      weekly: buildWeeklySeries(records, resolved).map((p) => ({
        label: formatShortDate(p.weekStart),
        Formula: p.formula,
        Breastmilk: p.breastmilk,
      })),
      distribution: buildDistributionSeries(records, resolved).map((p) => ({
        label: p.label,
        Formula: p.formula,
        Breastmilk: p.breastmilk,
      })),
      duration: buildDurationSeries(records, resolved).map((p) => ({
        label: formatShortDateTime(p.consumedAt),
        Formula: p.type === 'formula' ? Number(p.minutes.toFixed(1)) : null,
        Breastmilk: p.type === 'breastmilk' ? Number(p.minutes.toFixed(1)) : null,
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
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={ozTooltip} />
                <Legend wrapperStyle={LEGEND_STYLE} />
                <Line
                  type="monotone"
                  dataKey="Formula"
                  stroke={FORMULA_COLORS.daily}
                  strokeWidth={3}
                  dot={{ r: 3, fill: '#354A45', strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="Breastmilk"
                  stroke={BREASTMILK_COLOR}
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
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={ozTooltip} />
                <Legend wrapperStyle={LEGEND_STYLE} />
                <Bar dataKey="Formula" fill={FORMULA_COLORS.weekly} radius={[6, 6, 0, 0]} />
                <Bar dataKey="Breastmilk" fill={BREASTMILK_COLOR} radius={[6, 6, 0, 0]} />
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
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={ozTooltip} />
                <Legend wrapperStyle={LEGEND_STYLE} />
                <Bar dataKey="Formula" fill={FORMULA_COLORS.distribution} radius={[6, 6, 0, 0]} />
                <Bar dataKey="Breastmilk" fill={BREASTMILK_COLOR} radius={[6, 6, 0, 0]} />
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
                  formatter={(value, name) => [`${value} min`, String(name)]}
                />
                <Legend wrapperStyle={LEGEND_STYLE} />
                <Line
                  type="monotone"
                  dataKey="Formula"
                  stroke={FORMULA_COLORS.duration}
                  strokeWidth={3}
                  connectNulls
                  dot={{ r: 3, fill: '#354A45', strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="Breastmilk"
                  stroke={BREASTMILK_COLOR}
                  strokeWidth={3}
                  connectNulls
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
