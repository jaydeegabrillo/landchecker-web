import { act, fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  failBackend,
  pushPropertyUpdate,
  seedWatchlist,
} from '../test/fakeBackend'
import { FakeWebSocket } from '../test/fakeWebSocket'
import { loginReply, mockApi } from '../test/mockApi'
import { renderAt } from '../test/renderApp'
import { logInAsJane } from '../test/session'
import { sampleProperties } from '../test/sampleProperties'

describe('WatchlistPage', () => {
  it('asks a logged-out visitor to log in, coming back here after', async () => {
    mockApi({ 'POST /login': loginReply() })
    seedWatchlist(5)
    renderAt('/watchlist')
    const main = screen.getByRole('main')
    expect(
      within(main).getByRole('heading', {
        level: 2,
        name: 'Log in to see your watchlist',
      }),
    ).toBeInTheDocument()
    expect(
      within(main).getByRole('link', { name: 'Create an account' }),
    ).toHaveAttribute('href', '/register')
    fireEvent.click(within(main).getByRole('link', { name: 'Log in' }))
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'jane@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'password123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }))
    // Several hops (log in, return here, load the list): allow for a slow run.
    await screen.findByRole('link', { name: /^Account/ }, { timeout: 5000 })
    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: /1 saved/ },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument()
    expect(screen.getByTestId('location')).toHaveTextContent('/watchlist')
  })

  it('shows an empty state with a way to browse', async () => {
    logInAsJane()
    renderAt('/watchlist')
    expect(
      await screen.findByText('No saved properties yet'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Browse properties' }),
    ).toHaveAttribute('href', '/properties')
  })

  it('lists saved properties, newest first, and removes them', async () => {
    logInAsJane()
    seedWatchlist(3)
    seedWatchlist(5)
    renderAt('/watchlist')
    expect(
      await screen.findByRole('heading', { level: 1, name: /2 saved/ }),
    ).toBeInTheDocument()
    const cards = screen.getAllByRole('article')
    expect(cards).toHaveLength(2)
    expect(cards[0]).toHaveTextContent(sampleProperties[4].title)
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
    logInAsJane()
    failBackend()
    renderAt('/watchlist')
    const alert = await screen.findByRole('alert')
    expect(
      within(alert).getByRole('button', { name: 'Try again' }),
    ).toBeInTheDocument()
  })

  it('shows live changes on saved properties', async () => {
    logInAsJane()
    seedWatchlist(5)
    renderAt('/watchlist')
    const card = await screen.findByRole('article')
    act(() => {
      pushPropertyUpdate({
        id: 5,
        status: 'sold',
        changed_at: '2026-12-06T10:00:00Z',
      })
    })
    expect(within(card).getByText('Now sold')).toBeInTheDocument()
  })

  it('follows saves and removals made in another tab', async () => {
    logInAsJane()
    seedWatchlist(5)
    renderAt('/watchlist')
    await screen.findByRole('heading', { level: 1, name: /1 saved/ })
    const ws = FakeWebSocket.withToken()!
    const userChannel = JSON.stringify({ channel: 'UserChannel' })
    act(() => {
      ws.open()
      ws.receive({ type: 'welcome' })
      ws.receive({
        identifier: userChannel,
        message: {
          type: 'watchlist_item_added',
          watchlist_item: {
            id: 99,
            created_at: '2026-12-06T10:00:00Z',
            property: sampleProperties[2],
          },
        },
      })
    })
    expect(
      screen.getByRole('heading', { level: 1, name: /2 saved/ }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('article')[0]).toHaveTextContent(
      sampleProperties[2].title,
    )
    act(() => {
      ws.receive({
        identifier: userChannel,
        message: { type: 'watchlist_item_removed', id: 99, property_id: 3 },
      })
    })
    expect(
      screen.getByRole('heading', { level: 1, name: /1 saved/ }),
    ).toBeInTheDocument()
  })
})
