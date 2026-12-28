import { Milk } from 'lucide-react'

/** Top application bar with the app name and timezone note. */
export function Header() {
  return (
    <header className="border-b border-sage/30 bg-card">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-soft-sage text-forest">
          <Milk className="h-6 w-6" aria-hidden="true" />
        </span>
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">Mattheo's Milk Tracker</h1>
          <p className="text-sm">Prepared and consumed milk · oz · Asia/Manila</p>
        </div>
      </div>
    </header>
  )
}
