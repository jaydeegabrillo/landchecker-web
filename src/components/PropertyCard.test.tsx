import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderAt } from '../test/renderApp'
import { sampleProperties } from '../test/sampleProperties'

async function firstCard() {
  const cards = await screen.findAllByRole('article')
  return cards[0]
}

describe('PropertyCard', () => {
  it('shows the cover photo, as decoration beside the title', async () => {
    renderAt('/properties')
    const card = await firstCard()
    const img = card.querySelector('[data-testid="property-art"] img')
    expect(img).toHaveAttribute('src', sampleProperties[0].images[0].url)
    expect(img).toHaveAttribute('alt', '')
  })

  it('shows the line drawing for a listing without photos', async () => {
    renderAt('/properties')
    await firstCard()
    const card = screen
      .getAllByRole('article')
      .find((c) => c.textContent?.includes(sampleProperties[1].title))!
    expect(card.querySelector('[data-testid="property-art"] img')).toBeNull()
    const art = card.querySelector('[data-testid="property-art"] svg')
    expect(art?.getAttribute('aria-hidden')).toBe('true')
  })

  it('falls back to the drawing when the photo fails to load', async () => {
    renderAt('/properties')
    const card = await firstCard()
    fireEvent.error(card.querySelector('[data-testid="property-art"] img')!)
    expect(card.querySelector('[data-testid="property-art"] img')).toBeNull()
    expect(
      card.querySelector('[data-testid="property-art"] svg'),
    ).not.toBeNull()
  })

  it('shows the listing tag, status, title, suburb, meta and price', async () => {
    renderAt('/properties')
    const card = await firstCard()
    const c = within(card)
    expect(c.getByText(/^For (sale|rent)$/)).toBeInTheDocument()
    expect(
      c.getByText(/^(Available|Under offer|Sold|Leased)$/),
    ).toBeInTheDocument()
    expect(c.getByRole('heading', { level: 2 })).toBeInTheDocument()
    expect(c.getByRole('link')).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/properties\/\d+$/),
    )
    expect(c.getByText(sampleProperties[0].suburb_or_city)).toBeInTheDocument()
    expect(
      c.getByText(/^(House|Apartment|Townhouse|Unit|Land)$/),
    ).toBeInTheDocument()
    expect(c.getByTestId('price')).toBeInTheDocument()
  })

  it('keeps the heart button inside the card but outside the title link', async () => {
    renderAt('/properties')
    const card = await firstCard()
    const heart = within(card).getByRole('button', { name: /watchlist/i })
    expect(within(card).getByRole('link')).not.toContainElement(heart)
  })
})

describe('Pagination', () => {
  it('names the Previous and Next links on page 2', async () => {
    renderAt('/properties?page=2')
    const nav = await screen.findByRole('navigation', { name: 'Pagination' })
    expect(within(nav).getByRole('link', { name: 'Previous' })).toBeVisible()
    expect(within(nav).getByRole('link', { name: 'Next' })).toBeVisible()
    expect(within(nav).getByRole('link', { name: '2' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })
})
