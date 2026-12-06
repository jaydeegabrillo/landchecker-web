import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { errorReply, jane, loginReply, mockApi } from '../test/mockApi'
import { deferred } from '../test/session'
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
    mockApi({
      'POST /users': errorReply(422, 'validation_failed', 'Validation failed', {
        details: { email: ['has already been taken'] },
      }),
    })
    renderAt('/register')
    fillValid()
    submit()
    expect(
      await screen.findByText('Email has already been taken'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  it('creates the account, logs in, and goes to Explore', async () => {
    const created = deferred<{ status: number; body: typeof jane }>()
    const { calls } = mockApi({
      'POST /users': () => created.promise,
      'POST /login': loginReply(),
    })
    renderAt('/register')
    fillValid()
    submit()
    expect(
      screen.getByRole('button', { name: 'Creating account…' }),
    ).toBeDisabled()
    created.resolve({ status: 201, body: jane })
    expect(
      await screen.findByRole('link', { name: /^Account/ }),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/),
    )
    // The home page then loads listings; only the account calls matter here.
    const accountCalls = calls.filter(
      (c) =>
        !['/properties', '/watchlist_items'].some((p) => c.path.startsWith(p)),
    )
    expect(accountCalls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'POST /users',
      'POST /login',
    ])
    expect(calls[0].body).toEqual({
      user: {
        name: 'Jo Citizen',
        email: 'jo@example.com',
        password: 'longenough',
      },
    })
    expect(calls[1].body).toEqual({
      email: 'jo@example.com',
      password: 'longenough',
    })
  })

  it('sends the person to log in when the account is made but login fails', async () => {
    mockApi({
      'POST /users': { status: 201, body: jane },
      'POST /login': errorReply(429, 'rate_limited', 'Too many requests.', {
        headers: { 'Retry-After': '60' },
      }),
    })
    renderAt('/register')
    fillValid()
    submit()
    expect(
      await screen.findByText('Account created. Log in to continue.'),
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(/^\/login$/),
    )
  })

  it('explains the sign-up rate limit', async () => {
    mockApi({
      'POST /users': errorReply(429, 'rate_limited', 'Too many requests.', {
        headers: { 'Retry-After': '1800' },
      }),
    })
    renderAt('/register')
    fillValid()
    submit()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many attempts. Try again in 30 minutes.',
    )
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
