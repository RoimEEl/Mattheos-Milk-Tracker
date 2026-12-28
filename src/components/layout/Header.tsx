import { AccountControls } from './AccountControls'
import { BabyAvatar } from './BabyAvatar'
import { DataControls } from './DataControls'

/** Top application bar with the app name, timezone note and data controls. */
export function Header() {
  return (
    <header className="border-b border-sage/30 bg-card">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-5 sm:px-6">
        <BabyAvatar size="lg" />
        <div className="mr-auto min-w-0">
          <h1 className="text-xl font-bold sm:text-2xl">Mattheo's Milk Tracker</h1>
          <p className="text-sm">Prepared and consumed milk · oz · Asia/Manila</p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <AccountControls />
          <DataControls />
        </div>
      </div>
    </header>
  )
}
