import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { apiUrl } from './config'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('routes', () => {
  it('/ shows the home page with the API address and a Log in link', () => {
    renderAt('/')
    expect(
      screen.getByRole('heading', { name: 'Landchecker' }),
    ).toBeInTheDocument()
    expect(screen.getByText(apiUrl)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login',
    )
  })
  it('/login shows the login form with the logo linking home', () => {
    renderAt('/login')
    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Landchecker' })).toHaveAttribute(
      'href',
      '/',
    )
  })
  it('/login/ with a trailing slash also shows the login form', () => {
    renderAt('/login/')
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
  })
  it.each(['/nope', '/login/extra', '/a/b/c'])(
    '%s shows Page not found with a link home',
    (path) => {
      renderAt(path)
      expect(
        screen.getByRole('heading', { name: 'Page not found' }),
      ).toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute(
        'href',
        '/',
      )
    },
  )
})

describe('navigation', () => {
  it('Log in on the home page opens the login form, and the logo goes back', () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('link', { name: 'Log in' }))
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Landchecker' }))
    expect(
      screen.getByRole('heading', { name: 'Landchecker' }),
    ).toBeInTheDocument()
  })
  it('Home on the not-found page opens the home page', () => {
    renderAt('/nope')
    fireEvent.click(screen.getByRole('link', { name: 'Home' }))
    expect(
      screen.getByRole('heading', { name: 'Landchecker' }),
    ).toBeInTheDocument()
  })
})

describe('App', () => {
  it('makes no network request when it renders', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    renderAt('/')
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
