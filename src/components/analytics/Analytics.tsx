import type { PeriodSelection } from '../../lib/calculations'
import { SectionCard } from '../ui/SectionCard'

interface AnalyticsProps {
  period: PeriodSelection
}

/** Charts section. */
export function Analytics({ period: _period }: AnalyticsProps) {
  return (
    <SectionCard title="Analytics">
      <div className="grid gap-4 lg:grid-cols-2">
        {['Daily consumption', 'Weekly consumption', 'Feeding distribution', 'Duration trend'].map(
          (title) => (
            <div
              key={title}
              className="flex h-48 items-center justify-center rounded-xl bg-soft-sage text-sm"
            >
              {title}
            </div>
          ),
        )}
      </div>
    </SectionCard>
  )
}
