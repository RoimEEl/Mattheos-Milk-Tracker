import { SectionCard } from '../ui/SectionCard'

/** Charts section. */
export function Analytics() {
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
