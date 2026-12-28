import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { AccountControls } from './AccountControls'
import { BabyAvatar } from './BabyAvatar'
import { DataControls } from './DataControls'

/** Top application bar: avatar + title always; controls inline on desktop, behind a hamburger menu on mobile. */
export function Header() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="relative border-b border-sage/30 bg-card">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-4 sm:px-6 sm:py-5">
        <BabyAvatar size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="text-base font-bold leading-tight sm:text-2xl">Mattheo's Milk Tracker</h1>
          <p className="mt-0.5 hidden text-xs leading-snug text-muted sm:block sm:text-sm">
            Prepared and consumed milk · oz · Asia/Manila
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="header-menu"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sage bg-card text-forest transition hover:bg-soft-sage sm:hidden"
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
        <div
          id="header-menu"
          className={`${
            menuOpen ? 'flex' : 'hidden'
          } absolute inset-x-0 top-full z-20 flex-col items-start gap-3 border-b border-sage/30 bg-card px-4 py-4 shadow-md sm:static sm:flex sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:gap-2 sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none`}
        >
          <AccountControls />
          <DataControls />
        </div>
      </div>
    </header>
  )
}
