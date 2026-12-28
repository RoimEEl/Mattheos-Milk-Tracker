import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App layout', () => {
  it('renders all main sections', () => {
    render(<App />)
    for (const heading of [
      'Dashboard',
      'Preparation',
      'Statistics',
      'Analytics',
      'History',
    ]) {
      expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument()
    }
  })
})
