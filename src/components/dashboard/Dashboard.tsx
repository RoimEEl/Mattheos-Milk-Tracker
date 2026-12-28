import { SectionCard } from '../ui/SectionCard'

const METRICS = [
  "Today's total",
  'Daily average',
  'Weekly average',
  'Latest feeding',
  'Average per feeding',
  "Today's sessions",
]

/** Overview cards for key feeding metrics. */
export function Dashboard() {
  return (
    <SectionCard title="Dashboard">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {METRICS.map((label) => (
          <div key={label} className="rounded-xl bg-soft-sage p-4">
            <p className="text-xs font-medium">{label}</p>
            <p className="mt-2 font-heading text-xl font-bold text-forest">—</p>
          </div>
        ))}
      </div>
    </SectionCard>
  )
}
