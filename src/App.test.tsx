import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { addToWatchlist } from './api'
import { renderAt } from './test/renderApp'

describe('shared header', () => {
  it.each(['/', '/watchlist', '/login', '/register', '/nope'])(
    '%s has the header navigation',
    async (path) => {
      renderAt(path)
      const nav = screen.getByRole('navigation', { name: 'Main' })
      expect(
        within(nav).getByRole('link', { name: 'Explore' }),
      ).toHaveAttribute('href', '/')
      expect(
        within(nav).getByRole('link', { name: /^Watchlist/ }),
      ).toHaveAttribute('href', '/watchlist')
      expect(within(nav).getByRole('link', { name: 'Log in' })).toHaveAttribute(
        'href',
        '/login',
      )
      expect(screen.getByRole('link', { name: 'Landchecker' })).toHaveAttribute(
        'href',
        '/',
      )
    },
  )
  it('shows how many properties are saved', async () => {
    await addToWatchlist(3)
    renderAt('/')
    const link = screen.getByRole('link', { name: /^Watchlist/ })
    expect(await within(link).findByText('1')).toBeInTheDocument()
  })
})

describe('routes', () => {
  it('/ shows the explore page', () => {
    renderAt('/')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Explore properties' }),
    ).toBeInTheDocument()
  })
  it('/watchlist shows the watchlist page', () => {
    renderAt('/watchlist')
    expect(
      screen.getByRole('heading', { level: 1, name: /^Watchlist/ }),
    ).toBeInTheDocument()
  })
  it('/register shows the register page', () => {
    renderAt('/register')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Create an account' }),
    ).toBeInTheDocument()
  })
  it('/login shows the login form', () => {
    renderAt('/login')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Log in' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
  })
  it.each(['/nope', '/login/extra', '/a/b/c'])(
    '%s shows Page not found with a way back',
    (path) => {
      renderAt(path)
      expect(
        screen.getByRole('heading', { name: 'Page not found' }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('link', { name: 'Back to Explore' }),
      ).toHaveAttribute('href', '/')
    },
  )
  it('makes no network request when it renders', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    renderAt('/')
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
