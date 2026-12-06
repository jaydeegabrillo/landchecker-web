import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { seedWatchlist } from './test/fakeBackend'
import { mockApi } from './test/mockApi'
import { renderAt } from './test/renderApp'
import { logInAsJane } from './test/session'

describe('shared header', () => {
  it.each(['/', '/properties', '/watchlist', '/login', '/register', '/nope'])(
    '%s has the header navigation and footer',
    (path) => {
      renderAt(path)
      const nav = screen.getByRole('navigation', { name: 'Main' })
      expect(
        within(nav).getByRole('button', { name: 'Properties' }),
      ).toHaveAttribute('aria-expanded', 'false')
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
      expect(screen.getByRole('contentinfo')).not.toHaveTextContent(
        'Sample data',
      )
    },
  )
  it('shows no saved count to a logged-out visitor', () => {
    renderAt('/')
    const link = screen.getByRole('link', { name: /^Watchlist/ })
    expect(link).toHaveTextContent(/^Watchlist$/)
  })
  it('shows how many properties are saved', async () => {
    logInAsJane()
    seedWatchlist(3)
    renderAt('/')
    const link = screen.getByRole('link', { name: /^Watchlist/ })
    expect(await within(link).findByText('1')).toBeInTheDocument()
  })
})

describe('Properties menu', () => {
  function open() {
    const button = screen.getByRole('button', { name: 'Properties' })
    fireEvent.click(button)
    return button
  }

  it('closes when keyboard focus moves past it', () => {
    renderAt('/watchlist')
    const button = open()
    const forRent = screen.getByRole('link', { name: 'For rent' })
    const watchlist = screen.getByRole('link', { name: /^Watchlist/ })
    fireEvent.blur(forRent, { relatedTarget: watchlist })
    expect(button).toHaveAttribute('aria-expanded', 'false')
  })

  it('stays open on a blur with no new focus target, so an item click still lands', () => {
    renderAt('/watchlist')
    const button = open()
    fireEvent.blur(button, { relatedTarget: null })
    expect(button).toHaveAttribute('aria-expanded', 'true')
  })

  it('stays open while focus moves between its own items', () => {
    renderAt('/watchlist')
    const button = open()
    const forSale = screen.getByRole('link', { name: 'For sale' })
    const forRent = screen.getByRole('link', { name: 'For rent' })
    fireEvent.blur(forSale, { relatedTarget: forRent })
    expect(button).toHaveAttribute('aria-expanded', 'true')
  })

  it('opens to All properties, For sale and For rent', () => {
    renderAt('/watchlist')
    const button = open()
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(
      screen.getByRole('link', { name: 'All properties' }),
    ).toHaveAttribute('href', '/properties')
    expect(screen.getByRole('link', { name: 'For sale' })).toHaveAttribute(
      'href',
      '/properties?listing_type=sale',
    )
    expect(screen.getByRole('link', { name: 'For rent' })).toHaveAttribute(
      'href',
      '/properties?listing_type=rent',
    )
  })

  it('closes and navigates when an item is chosen', () => {
    renderAt('/watchlist')
    open()
    fireEvent.click(screen.getByRole('link', { name: 'For rent' }))
    expect(screen.getByTestId('location')).toHaveTextContent(
      /^\/properties\?listing_type=rent$/,
    )
    expect(
      screen.queryByRole('link', { name: 'For sale' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Properties' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('closes on Escape and returns focus to the button', () => {
    renderAt('/watchlist')
    const button = open()
    const item = screen.getByRole('link', { name: 'For sale' })
    item.focus()
    fireEvent.keyDown(item, { key: 'Escape' })
    expect(
      screen.queryByRole('link', { name: 'For sale' }),
    ).not.toBeInTheDocument()
    expect(document.activeElement).toBe(button)
  })

  it('closes when clicking elsewhere', () => {
    renderAt('/watchlist')
    open()
    fireEvent.mouseDown(document.body)
    expect(
      screen.queryByRole('link', { name: 'For sale' }),
    ).not.toBeInTheDocument()
  })
})

describe('routes', () => {
  it('/ shows the home page', () => {
    renderAt('/')
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Find your next place, for sale or for rent',
      }),
    ).toBeInTheDocument()
  })
  it('/properties shows the listings page', () => {
    renderAt('/properties')
    expect(
      screen.getByRole('heading', { level: 1, name: 'All properties' }),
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
        screen.getByRole('link', { name: 'Back to home' }),
      ).toHaveAttribute('href', '/')
      // The deep orange: light orange text on the tint is too faint to read.
      expect(screen.getByText('404')).toHaveClass('text-brand-text')
    },
  )
  it('makes no account request for a visitor', () => {
    const { calls } = mockApi({})
    renderAt('/')
    const accountCalls = calls.filter((c) =>
      ['/users', '/login', '/logout'].some((p) => c.path.startsWith(p)),
    )
    expect(accountCalls).toEqual([])
  })
})
