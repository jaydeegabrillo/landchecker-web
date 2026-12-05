import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { configureFakeApi } from '../api/fakeApi'
import { renderAt } from '../test/renderApp'

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
}

function expectFieldError(label: string, message: string) {
  const field = screen.getByLabelText(label)
  expect(field).toHaveAttribute('aria-invalid', 'true')
  const describedBy = field.getAttribute('aria-describedby') ?? ''
  expect(document.getElementById(describedBy)).toHaveTextContent(message)
}

function fillValid() {
  fill('Name', 'Jo Citizen')
  fill('Email', 'jo@example.com')
  fill('Password', 'longenough')
  fill('Confirm password', 'longenough')
}

describe('RegisterPage', () => {
  it('has labelled Name, Email, Password and Confirm password fields', () => {
    renderAt('/register')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Create an account' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveAttribute(
      'autocomplete',
      'name',
    )
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Password')).toHaveAttribute(
      'autocomplete',
      'new-password',
    )
    expect(screen.getByLabelText('Confirm password')).toHaveAttribute(
      'type',
      'password',
    )
  })

  it('shows errors for empty fields', () => {
    renderAt('/register')
    submit()
    expectFieldError('Name', 'Enter your name')
    expectFieldError('Email', 'Enter your email')
    expectFieldError('Password', 'Enter a password')
  })

  it('checks name length, password length and the confirmation', () => {
    renderAt('/register')
    fill('Name', 'x'.repeat(101))
    fill('Email', 'jo@example.com')
    fill('Password', 'short12')
    fill('Confirm password', 'different')
    submit()
    expectFieldError('Name', 'Name must be 100 characters or fewer')
    expectFieldError('Password', 'Password must be at least 8 characters')
    expectFieldError('Confirm password', 'Passwords do not match')
  })

  it('shows the API field error for a taken email', async () => {
    renderAt('/register')
    fillValid()
    fill('Email', 'taken@example.com')
    submit()
    expect(
      await screen.findByText('Email has already been taken'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  it('shows a loading state, then success', async () => {
    configureFakeApi({ delayMs: 50 })
    renderAt('/register')
    fillValid()
    submit()
    expect(
      screen.getByRole('button', { name: 'Creating account…' }),
    ).toBeDisabled()
    expect(
      await screen.findByRole('heading', { name: 'Account created' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Browse properties' }),
    ).toHaveAttribute('href', '/')
  })

  it('links to log in', () => {
    renderAt('/register')
    const main = screen.getByRole('main')
    expect(within(main).getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login',
    )
  })
})
