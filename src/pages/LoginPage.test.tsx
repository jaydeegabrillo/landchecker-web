import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { configureFakeApi } from '../api/fakeApi'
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
    configureFakeApi({ delayMs: 50 })
    renderPage()
    submit()
    expectFieldError('Email', 'Enter your email')
    expectFieldError('Password', 'Enter your password')
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled()
  })

  it('rejects an invalid email address', () => {
    renderPage()
    fill('Email', 'not-an-email')
    fill('Password', 'secret')
    submit()
    expectFieldError('Email', 'Enter a valid email address')
  })

  it('shows a loading state, then success', async () => {
    configureFakeApi({ delayMs: 50 })
    renderPage()
    fill('Email', 'jo@example.com')
    fill('Password', 'secret')
    submit()
    expect(screen.getByRole('button', { name: 'Logging in…' })).toBeDisabled()
    expect(
      await screen.findByRole('heading', { name: "You're logged in" }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Browse properties' }),
    ).toHaveAttribute('href', '/')
  })

  it('shows the API error for wrong credentials and keeps the input', async () => {
    renderPage()
    fill('Email', 'jo@example.com')
    fill('Password', 'wrong')
    submit()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password',
    )
    expect(screen.getByLabelText('Email')).toHaveValue('jo@example.com')
  })

  it('never sends a request or changes the URL', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const { container } = renderPage()
    fill('Email', 'jo@example.com')
    fill('Password', 'secret')
    const form = container.querySelector('form') as HTMLFormElement
    expect(form).toHaveAttribute('novalidate')
    expect(fireEvent.submit(form)).toBe(false)
    await screen.findByRole('heading', { name: "You're logged in" })
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(screen.getByTestId('location')).toHaveTextContent(/^\/login$/)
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
