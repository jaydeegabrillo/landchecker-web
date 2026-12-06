import { act, fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { addToWatchlist } from '../api'
import { pushFakeUpdate } from '../api/fakeApi'
import { renderAt } from '../test/renderApp'

const TITLE = 'Character terrace in a leafy street'

describe('PropertyDetailPage', () => {
  it('shows decorative property art above the title', async () => {
    renderAt('/properties/3')
    const title = await screen.findByRole('heading', { level: 1, name: TITLE })
    const art = document.querySelector('[data-testid="property-art"] svg')
    expect(art).not.toBeNull()
    expect(art?.getAttribute('aria-hidden')).toBe('true')
    expect(
      art!.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('shows the full details of a property', async () => {
    renderAt('/properties/3')
    expect(screen.getByRole('status')).toHaveTextContent('Loading property…')
    expect(
      await screen.findByRole('heading', { level: 1, name: TITLE }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('27 Rose Lane, Paddington NSW 2021'),
    ).toBeInTheDocument()
    expect(screen.getByTestId('price')).toHaveTextContent('$2,190,000')
    expect(screen.getByText('$2,350,000').tagName).toBe('S')
    const facts = screen.getByRole('list', { name: 'Property facts' })
    expect(within(facts).getByText('Rooms').nextSibling).toHaveTextContent('3')
    expect(
      within(facts).getByText('Property type').nextSibling,
    ).toHaveTextContent('Townhouse')
    expect(
      within(facts).getByText('Listing type').nextSibling,
    ).toHaveTextContent('For sale')
    expect(within(facts).getByText('Status').nextSibling).toHaveTextContent(
      'Available',
    )
    expect(screen.getByText(/restored Victorian terrace/)).toBeInTheDocument()
  })

  it('adds to and removes from the watchlist', async () => {
    renderAt('/properties/3')
    fireEvent.click(
      await screen.findByRole('button', { name: /Add to watchlist/ }),
    )
    const remove = await screen.findByRole('button', {
      name: /Remove from watchlist/,
    })
    const watchlistLink = screen.getByRole('link', { name: /^Watchlist/ })
    expect(within(watchlistLink).getByText('1')).toBeInTheDocument()
    fireEvent.click(remove)
    expect(
      await screen.findByRole('button', { name: /Add to watchlist/ }),
    ).toBeInTheDocument()
    expect(within(watchlistLink).getByText('0')).toBeInTheDocument()
  })

  it.each(['/properties/999', '/properties/abc', '/properties/3/extra'])(
    '%s shows not found',
    async (path) => {
      renderAt(path)
      expect(
        await screen.findByRole('heading', { name: 'Page not found' }),
      ).toBeInTheDocument()
    },
  )

  it('shows an error state with a retry when the API fails', async () => {
    window.history.pushState({}, '', '/properties/3?simulate=error')
    renderAt('/properties/3?simulate=error')
    const alert = await screen.findByRole('alert')
    expect(
      within(alert).getByRole('button', { name: 'Try again' }),
    ).toBeInTheDocument()
  })

  it('shows a live price drop', async () => {
    renderAt('/properties/3')
    await screen.findByRole('heading', { level: 1, name: TITLE })
    act(() => {
      pushFakeUpdate({
        id: 3,
        discount_price: 2100000,
        changed_at: '2026-12-06T10:00:00Z',
      })
    })
    expect(screen.getByText('Price dropped')).toBeInTheDocument()
    expect(screen.getByTestId('price')).toHaveTextContent('$2,100,000')
  })

  it('links back to all properties by default', async () => {
    renderAt('/properties/3')
    expect(
      await screen.findByRole('link', { name: 'Back to results' }),
    ).toHaveAttribute('href', '/properties')
  })

  it('links back to the results the user came from', async () => {
    renderAt('/properties?listing_type=rent')
    const [first] = await screen.findAllByRole('article')
    fireEvent.click(within(first).getByRole('link'))
    expect(
      await screen.findByRole('link', { name: 'Back to results' }),
    ).toHaveAttribute('href', '/properties?listing_type=rent')
  })

  it('links back home when opened from the home page', async () => {
    renderAt('/')
    const section = screen.getByRole('region', { name: 'Latest listings' })
    const [first] = await within(section).findAllByRole('article')
    fireEvent.click(within(first).getByRole('link'))
    expect(
      await screen.findByRole('link', { name: 'Back to home' }),
    ).toHaveAttribute('href', '/')
  })

  it('links back to the watchlist when opened from it', async () => {
    await addToWatchlist(3)
    renderAt('/watchlist')
    const [first] = await screen.findAllByRole('article')
    fireEvent.click(within(first).getByRole('link'))
    expect(
      await screen.findByRole('link', { name: 'Back to watchlist' }),
    ).toHaveAttribute('href', '/watchlist')
  })
})
