import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Header } from './Header'

describe('Header', () => {
  it('collapses controls behind a hamburger menu on mobile', () => {
    render(<Header />)
    expect(screen.getByRole('heading', { name: "Mattheo's Milk Tracker" })).toBeInTheDocument()
    const menuButton = screen.getByRole('button', { name: 'Open menu' })
    expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    const menu = document.getElementById('header-menu')!
    expect(menu).toHaveClass('hidden')

    fireEvent.click(menuButton)
    expect(screen.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true')
    expect(menu).toHaveClass('flex')
    expect(menu).not.toHaveClass('hidden')
  })
})
