import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderAt } from '../test/renderApp'

async function firstCard() {
  const cards = await screen.findAllByRole('article')
  return cards[0]
}

describe('PropertyCard', () => {
  it('shows decorative property art in the picture panel', async () => {
    renderAt('/properties')
    const card = await firstCard()
    const art = card.querySelector('[data-testid="property-art"] svg')
    expect(art).not.toBeNull()
    expect(art?.getAttribute('aria-hidden')).toBe('true')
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
    expect(c.getByText(/, [A-Z]{2,3}$/)).toBeInTheDocument()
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
