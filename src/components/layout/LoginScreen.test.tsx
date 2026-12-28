import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const authMock = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
}))

vi.mock('../../lib/syncEngine', () => ({
  signInWithPassword: authMock.signInWithPassword,
}))

import { LoginScreen } from './LoginScreen'

describe('LoginScreen', () => {
  beforeEach(() => {
    authMock.signInWithPassword.mockReset()
  })

  it('shows only email, password and log in — no sign-up', () => {
    render(<LoginScreen />)
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /sign up|register|create account/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /sign up|register|create account/i })).not.toBeInTheDocument()
  })

  it('validates email and password before submitting', async () => {
    render(<LoginScreen />)
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('valid email')

    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'parent@example.com' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter your password')
    expect(authMock.signInWithPassword).not.toHaveBeenCalled()
  })

  it('signs in with email and password', async () => {
    authMock.signInWithPassword.mockResolvedValue(undefined)
    render(<LoginScreen />)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: ' parent@example.com ' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'secret123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    await waitFor(() =>
      expect(authMock.signInWithPassword).toHaveBeenCalledWith('parent@example.com', 'secret123'),
    )
  })

  it('shows sign-in errors', async () => {
    authMock.signInWithPassword.mockRejectedValue(new Error('Invalid login credentials'))
    render(<LoginScreen />)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'parent@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid login credentials')
  })
})
