import { useEffect, useState } from 'react'
import { Analytics } from './components/analytics/Analytics'
import { History } from './components/history/History'
import { Header } from './components/layout/Header'
import { LoginScreen } from './components/layout/LoginScreen'
import { PreparationForm } from './components/preparation/PreparationForm'
import { Statistics } from './components/statistics/Statistics'
import { FilterBar } from './components/ui/FilterBar'
import type { PeriodSelection } from './lib/calculations'
import { refreshRecords } from './lib/recordStore'
import { createSupabase } from './lib/supabase'
import { initSync, useSyncState } from './lib/syncEngine'

/** Root layout: auth gate when Supabase is configured, then the tracker sections. */
export default function App() {
  const [period, setPeriod] = useState<PeriodSelection>({ preset: '7d' })
  const [supabase] = useState(() => createSupabase())
  const syncState = useSyncState()

  useEffect(() => {
    void refreshRecords()
    return initSync(supabase)
  }, [supabase])

  if (supabase && !syncState.email) {
    if (syncState.status === 'signed-out') return <LoginScreen />
    return (
      <main className="flex min-h-screen items-center justify-center bg-ivory px-4">
        <p role="status" className="text-sm text-muted">
          Checking sign-in…
        </p>
      </main>
    )
  }

  return (
    <div className="min-h-screen bg-ivory">
      <Header />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <PreparationForm />
        <FilterBar value={period} onChange={setPeriod} />
        <Statistics period={period} />
        <Analytics period={period} />
        <History period={period} />
      </main>
    </div>
  )
}
