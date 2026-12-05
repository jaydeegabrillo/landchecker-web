import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import LoginPage from './LoginPage'

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <LoginPage />
    </MemoryRouter>,
  )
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

describe('LoginPage is a static display', () => {
  it('blocks form submission: no request, nothing in the URL', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const { container } = renderPage()
    const before = window.location.href
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'not-an-email' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'secret' },
    })
    const form = container.querySelector('form') as HTMLFormElement
    expect(form).toHaveAttribute('novalidate')
    expect(fireEvent.submit(form)).toBe(false) // false means preventDefault ran
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(window.location.href).toBe(before)
    expect(window.location.search).toBe('')
  })
  it('clicking Log in is prevented even with an invalid email', () => {
    const seen: boolean[] = []
    const onSubmit = (e: Event) => seen.push(e.defaultPrevented)
    document.addEventListener('submit', onSubmit)
    try {
      renderPage()
      fireEvent.change(screen.getByLabelText('Email'), {
        target: { value: 'not-an-email' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    } finally {
      document.removeEventListener('submit', onSubmit)
    }
    expect(seen).toEqual([true])
  })
  it('Forgot password? does nothing and leaves the URL alone', () => {
    renderPage()
    const link = screen.getByRole('link', { name: 'Forgot password?' })
    expect(fireEvent.click(link)).toBe(false)
    expect(window.location.hash).toBe('')
  })
})
