import { useEffect } from 'react'
import { refreshRecords } from './lib/recordStore'
import { Analytics } from './components/analytics/Analytics'
import { Dashboard } from './components/dashboard/Dashboard'
import { History } from './components/history/History'
import { Header } from './components/layout/Header'
import { PreparationForm } from './components/preparation/PreparationForm'
import { Statistics } from './components/statistics/Statistics'

/** Root layout: header plus all app sections. */
export default function App() {
  useEffect(() => {
    void refreshRecords()
  }, [])

  return (
    <div className="min-h-screen bg-ivory">
      <Header />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <Dashboard />
        <PreparationForm />
        <Statistics />
        <Analytics />
        <History />
      </main>
    </div>
  )
}
