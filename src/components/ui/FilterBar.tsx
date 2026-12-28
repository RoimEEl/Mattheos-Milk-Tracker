import type { PeriodPreset, PeriodSelection } from '../../lib/calculations'
import { addDaysToKey, todayDateKey } from '../../lib/calculations'

interface FilterBarProps {
  value: PeriodSelection
  onChange: (value: PeriodSelection) => void
}

const PRESETS: { preset: PeriodPreset; label: string }[] = [
  { preset: '7d', label: 'Last 7 days' },
  { preset: '30d', label: 'Last 30 days' },
  { preset: '90d', label: 'Last 90 days' },
  { preset: 'all', label: 'All time' },
  { preset: 'custom', label: 'Custom' },
]

/** Shared reporting period filter (7/30/90 days, all time, custom range). */
export function FilterBar({ value, onChange }: FilterBarProps) {
  const selectPreset = (preset: PeriodPreset) => {
    if (preset === 'custom') {
      const today = todayDateKey()
      onChange({
        preset: 'custom',
        start: value.start ?? addDaysToKey(today, -6),
        end: value.end ?? today,
      })
    } else {
      onChange({ preset })
    }
  }

  return (
    <div className="rounded-2xl border border-sage/25 bg-card p-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Reporting period">
        {PRESETS.map(({ preset, label }) => {
          const active = value.preset === preset
          return (
            <button
              key={preset}
              type="button"
              aria-pressed={active}
              onClick={() => selectPreset(preset)}
              className={`rounded-xl px-3 py-1.5 text-sm font-medium transition ${
                active
                  ? 'bg-sage text-forest'
                  : 'bg-soft-sage text-forest hover:brightness-95'
              }`}
            >
              {label}
            </button>
          )
        })}
      </div>
      {value.preset === 'custom' && (
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="text-xs font-medium text-forest">
            From
            <input
              type="date"
              value={value.start ?? ''}
              onChange={(e) => onChange({ ...value, start: e.target.value })}
              className="mt-1 block rounded-xl border border-sage/40 bg-card px-2 py-1.5 text-sm text-forest"
            />
          </label>
          <label className="text-xs font-medium text-forest">
            To
            <input
              type="date"
              value={value.end ?? ''}
              onChange={(e) => onChange({ ...value, end: e.target.value })}
              className="mt-1 block rounded-xl border border-sage/40 bg-card px-2 py-1.5 text-sm text-forest"
            />
          </label>
        </div>
      )}
    </div>
  )
}
