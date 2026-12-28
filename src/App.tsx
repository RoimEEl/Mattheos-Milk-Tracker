import { useEffect, useState } from 'react'
import { Analytics } from './components/analytics/Analytics'
import { Dashboard } from './components/dashboard/Dashboard'
import { History } from './components/history/History'
import { Header } from './components/layout/Header'
import { PreparationForm } from './components/preparation/PreparationForm'
import { Statistics } from './components/statistics/Statistics'
import { FilterBar } from './components/ui/FilterBar'
import type { PeriodSelection } from './lib/calculations'
import { refreshRecords } from './lib/recordStore'

/** Root layout: header, preparation, shared period filter and report sections. */
export default function App() {
  const [period, setPeriod] = useState<PeriodSelection>({ preset: '7d' })

  useEffect(() => {
    void refreshRecords()
  }, [])

  return (
    <div className="min-h-screen bg-ivory">
      <Header />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <Dashboard />
        <PreparationForm />
        <FilterBar value={period} onChange={setPeriod} />
        <Statistics />
        <Analytics />
        <History period={period} />
      </main>
    </div>
  )
}
