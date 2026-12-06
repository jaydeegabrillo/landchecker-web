import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { errorReply, jane, loginReply, mockApi } from '../test/mockApi'
import { deferred, seedSession } from '../test/session'
import { renderAt } from '../test/renderApp'

function renderPage() {
  return renderAt('/login')
}

describe('LoginPage', () => {
  it('shows the Landchecker logo, linking home', () => {
    renderPage()
    const logo = screen.getByRole('img', { name: 'Landchecker' })
    expect(logo).toHaveAttribute('src', expect.stringContaining('.svg'))
    expect(screen.getByRole('link', { name: 'Landchecker' })).toHaveAttribute(
      'href',
      '/',
    )
  })
  it('has a Log in heading', () => {
    renderPage()
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
  })
  it('has labelled Email and Password fields', () => {
    renderPage()
    const email = screen.getByLabelText('Email')
    expect(email).toHaveAttribute('type', 'email')
    expect(email).toHaveAttribute('autocomplete', 'email')
    const password = screen.getByLabelText('Password')
    expect(password).toHaveAttribute('type', 'password')
    expect(password).toHaveAttribute('autocomplete', 'current-password')
  })
  it('has a Log in button and a Forgot password? link', () => {
    renderPage()
    expect(screen.getByRole('button', { name: 'Log in' })).toHaveAttribute(
      'type',
      'submit',
    )
    expect(
      screen.getByRole('link', { name: 'Forgot password?' }),
    ).toBeInTheDocument()
  })
})

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
}

function expectFieldError(label: string, message: string) {
  const field = screen.getByLabelText(label)
  expect(field).toHaveAttribute('aria-invalid', 'true')
  const describedBy = field.getAttribute('aria-describedby') ?? ''
  expect(document.getElementById(describedBy)).toHaveTextContent(message)
}

describe('LoginPage form', () => {
  it('shows field errors on an empty submit, without calling the API', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    renderPage()
    submit()
    expectFieldError('Email', 'Enter your email')
    expectFieldError('Password', 'Enter your password')
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('rejects an invalid email address', () => {
    renderPage()
    fill('Email', 'not-an-email')
    fill('Password', 'secret')
    submit()
    expectFieldError('Email', 'Enter a valid email address')
  })

  it('logs in through the API, then goes to Explore showing the name', async () => {
    const reply = deferred<ReturnType<typeof loginReply>>()
    const { calls } = mockApi({ 'POST /login': () => reply.promise })
    renderPage()
    fill('Email', ' jane@example.com ')
    fill('Password', 'secret123')
    submit()
    expect(screen.getByRole('button', { name: 'Logging in…' })).toBeDisabled()
    reply.resolve(loginReply())
    expect(
      await screen.findByRole('link', { name: /^Account/ }),
    ).toHaveTextContent('Jane')
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/),
    )
    expect(calls[0].body).toEqual({
      email: 'jane@example.com',
      password: 'secret123',
    })
    expect(JSON.parse(localStorage.getItem('landchecker.session')!).token).toBe(
      'tok-123',
    )
  })

  it('returns to the page that sent the person to log in', async () => {
    mockApi({ 'POST /login': loginReply() })
    renderAt('/properties')
    fireEvent.click(screen.getByRole('link', { name: 'Log in' }))
    fill('Email', 'jane@example.com')
    fill('Password', 'secret123')
    submit()
    await screen.findByRole('link', { name: /^Account/ })
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(
        /^\/properties$/,
      ),
    )
  })

  it('shows the API error for wrong credentials and keeps the input', async () => {
    mockApi({
      'POST /login': errorReply(
        401,
        'invalid_credentials',
        'Invalid email or password',
      ),
    })
    renderPage()
    fill('Email', 'jo@example.com')
    fill('Password', 'wrong')
    submit()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password',
    )
    expect(screen.getByLabelText('Email')).toHaveValue('jo@example.com')
    expect(localStorage.getItem('landchecker.session')).toBeNull()
  })

  it('explains the rate limit with the wait from Retry-After', async () => {
    mockApi({
      'POST /login': errorReply(
        429,
        'rate_limited',
        'Too many requests. Try again later.',
        {
          headers: { 'Retry-After': '180' },
        },
      ),
    })
    renderPage()
    fill('Email', 'jo@example.com')
    fill('Password', 'secret')
    submit()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many attempts. Try again in 3 minutes.',
    )
  })

  it('explains an unreachable server', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('failed'))
    renderPage()
    fill('Email', 'jo@example.com')
    fill('Password', 'secret')
    submit()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      "Can't reach the server",
    )
  })

  it('sends a logged-in person to their account', async () => {
    seedSession()
    mockApi({ 'GET /users/7': { body: jane } })
    renderPage()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Your account' }),
    ).toBeInTheDocument()
  })

  it('submits without reloading the page', () => {
    const { container } = renderPage()
    const form = container.querySelector('form') as HTMLFormElement
    expect(form).toHaveAttribute('novalidate')
    expect(fireEvent.submit(form)).toBe(false)
  })

  it('links to register', () => {
    renderPage()
    const main = screen.getByRole('main')
    expect(
      within(main).getByRole('link', { name: 'Register' }),
    ).toHaveAttribute('href', '/register')
  })

  it('Forgot password? does nothing and leaves the URL alone', () => {
    renderPage()
    const link = screen.getByRole('link', { name: 'Forgot password?' })
    expect(fireEvent.click(link)).toBe(false)
    expect(window.location.hash).toBe('')
  })
})
