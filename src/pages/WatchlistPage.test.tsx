import { act, fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { addToWatchlist } from '../api'
import { pushFakeUpdate } from '../api/fakeApi'
import { renderAt } from '../test/renderApp'

describe('WatchlistPage', () => {
  it('shows an empty state with a way to browse', async () => {
    renderAt('/watchlist')
    expect(
      await screen.findByText('No saved properties yet'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Browse properties' }),
    ).toHaveAttribute('href', '/properties')
  })

  it('lists saved properties and removes them', async () => {
    await addToWatchlist(3)
    await addToWatchlist(5)
    renderAt('/watchlist')
    expect(
      await screen.findByRole('heading', { level: 1, name: /2 saved/ }),
    ).toBeInTheDocument()
    const cards = screen.getAllByRole('article')
    expect(cards).toHaveLength(2)
    fireEvent.click(
      within(cards[0]).getByRole('button', { name: 'Remove from watchlist' }),
    )
    await screen.findByRole('heading', { level: 1, name: /1 saved/ })
    expect(screen.getAllByRole('article')).toHaveLength(1)
    const watchlistLink = screen.getByRole('link', { name: /^Watchlist/ })
    expect(within(watchlistLink).getByText('1')).toBeInTheDocument()
    fireEvent.click(
      within(screen.getByRole('article')).getByRole('button', {
        name: 'Remove from watchlist',
      }),
    )
    expect(
      await screen.findByText('No saved properties yet'),
    ).toBeInTheDocument()
  })

  it('shows an error state with a retry when the API fails', async () => {
    window.history.pushState({}, '', '/watchlist?simulate=error')
    renderAt('/watchlist?simulate=error')
    const alert = await screen.findByRole('alert')
    expect(
      within(alert).getByRole('button', { name: 'Try again' }),
    ).toBeInTheDocument()
  })

  it('shows live changes on saved properties', async () => {
    await addToWatchlist(5)
    renderAt('/watchlist')
    const card = await screen.findByRole('article')
    act(() => {
      pushFakeUpdate({
        id: 5,
        status: 'sold',
        changed_at: '2026-12-06T10:00:00Z',
      })
    })
    expect(within(card).getByText('Now sold')).toBeInTheDocument()
  })
})
