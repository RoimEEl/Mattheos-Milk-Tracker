import { SectionCard } from '../ui/SectionCard'

/** Form for logging a newly prepared bottle and active timers. */
export function PreparationForm() {
  return (
    <SectionCard title="Preparation">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-sage/30 bg-ivory p-4">
          <label htmlFor="prepared-amount" className="text-sm font-medium text-forest">
            Amount prepared (oz)
          </label>
          <input
            id="prepared-amount"
            type="number"
            disabled
            placeholder="e.g. 4.5"
            className="mt-2 w-full rounded-xl border border-sage/40 bg-card px-3 py-2 text-forest"
          />
          <button
            type="button"
            disabled
            className="mt-3 w-full rounded-xl bg-sage px-4 py-2 font-semibold text-forest"
          >
            Submit
          </button>
        </div>
        <div className="rounded-xl bg-soft-sage p-4 text-sm">
          Active feedings will appear here.
        </div>
      </div>
    </SectionCard>
  )
}
