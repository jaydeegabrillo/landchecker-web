import { act, fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  failBackend,
  pushPropertyUpdate,
  seedWatchlist,
} from '../test/fakeBackend'
import { logInAsJane } from '../test/session'
import { renderAt } from '../test/renderApp'

const TITLE = 'Character terrace in a leafy street'

describe('PropertyDetailPage', () => {
  it('shows the first photo above the title, with thumbnails to switch', async () => {
    renderAt('/properties/3')
    const title = await screen.findByRole('heading', { level: 1, name: TITLE })
    const photo = screen.getByRole('img', { name: `${TITLE}, photo 1` })
    expect(
      photo.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
    const thumbs = within(screen.getByRole('list', { name: 'Photos' }))
    expect(
      thumbs.getByRole('button', { name: 'Show photo 1 of 2' }),
    ).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(thumbs.getByRole('button', { name: 'Show photo 2 of 2' }))
    expect(
      screen.getByRole('img', { name: `${TITLE}, photo 2` }),
    ).toHaveAttribute('src', 'https://img.example.com/3-1.jpg')
  })

  it('shows decorative property art when the listing has no photos', async () => {
    renderAt('/properties/2')
    await screen.findByRole('heading', { level: 1 })
    const art = document.querySelector('[data-testid="property-art"] svg')
    expect(art?.getAttribute('aria-hidden')).toBe('true')
    expect(screen.queryByRole('list', { name: 'Photos' })).toBeNull()
  })

  it('shows the full details of a property', async () => {
    renderAt('/properties/3')
    expect(screen.getByRole('status')).toHaveTextContent('Loading property…')
    expect(
      await screen.findByRole('heading', { level: 1, name: TITLE }),
    ).toBeInTheDocument()
    expect(screen.getByText('27 Rose Lane, Paddington')).toBeInTheDocument()
    expect(screen.getByTestId('price')).toHaveTextContent('$2,190,000')
    expect(screen.getByText('$2,350,000').tagName).toBe('S')
    const facts = screen.getByRole('list', { name: 'Property facts' })
    expect(within(facts).getByText('Bedrooms').nextSibling).toHaveTextContent(
      '3',
    )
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

  it('links to the location on Google Maps in a new tab', async () => {
    renderAt('/properties/3')
    const link = await screen.findByRole('link', {
      name: /View on map/,
    })
    expect(link).toHaveAttribute(
      'href',
      'https://www.google.com/maps/search/?api=1&query=27+Rose+Lane%2C+Paddington',
    )
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    expect(link).toHaveAccessibleName(/opens in a new tab/)
  })

  it('shows how to contact the seller, with email and phone links', async () => {
    renderAt('/properties/3')
    const contact = await screen.findByRole('region', {
      name: 'Contact the seller',
    })
    expect(within(contact).getByText('Sam Seller')).toBeInTheDocument()
    expect(
      within(contact).getByRole('link', { name: 'sam@example.com' }),
    ).toHaveAttribute('href', 'mailto:sam@example.com')
    expect(
      within(contact).getByRole('link', { name: '0412 345 678' }),
    ).toHaveAttribute('href', 'tel:0412345678')
  })

  it('shows only the contact details an agency listing has', async () => {
    renderAt('/properties/6')
    const contact = await screen.findByRole('region', {
      name: 'Contact the seller',
    })
    expect(within(contact).getByText('Harbour & Co Realty')).toBeInTheDocument()
    expect(
      within(contact).getByRole('link', { name: '03 9000 1234' }),
    ).toHaveAttribute('href', 'tel:0390001234')
    expect(within(contact).queryByRole('link', { name: /@/ })).toBeNull()
  })

  it('tells the seller it is their listing, with a link to all of them', async () => {
    logInAsJane()
    renderAt('/properties/4')
    expect(await screen.findByText('This is your listing.')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'See all your listings' }),
    ).toHaveAttribute('href', '/my-listings')
  })

  it("does not call someone else's listing yours", async () => {
    logInAsJane()
    renderAt('/properties/3')
    await screen.findByRole('heading', { level: 1, name: TITLE })
    expect(screen.queryByText('This is your listing.')).toBeNull()
  })

  it('adds to and removes from the watchlist', async () => {
    logInAsJane()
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
    failBackend()
    renderAt('/properties/3')
    const alert = await screen.findByRole('alert')
    expect(
      within(alert).getByRole('button', { name: 'Try again' }),
    ).toBeInTheDocument()
  })

  it('shows a live price drop', async () => {
    renderAt('/properties/3')
    await screen.findByRole('heading', { level: 1, name: TITLE })
    act(() => {
      pushPropertyUpdate({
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
    logInAsJane()
    seedWatchlist(3)
    renderAt('/watchlist')
    const [first] = await screen.findAllByRole('article')
    fireEvent.click(within(first).getByRole('link'))
    expect(
      await screen.findByRole('link', { name: 'Back to watchlist' }),
    ).toHaveAttribute('href', '/watchlist')
  })
})
