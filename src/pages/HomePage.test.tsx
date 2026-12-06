import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderAt } from '../test/renderApp'

const HERO = 'Find your next place, for sale or for rent'

function location() {
  return screen.getByTestId('location').textContent
}

describe('HomePage', () => {
  it('shows the headline with links to sale and rent listings', () => {
    renderAt('/')
    expect(
      screen.getByRole('heading', { level: 1, name: HERO }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Properties for sale' }),
    ).toHaveAttribute('href', '/properties?listing_type=sale')
    expect(
      screen.getByRole('link', { name: 'Properties for rent' }),
    ).toHaveAttribute('href', '/properties?listing_type=rent')
  })

  it('shows listing counts once loaded', async () => {
    renderAt('/')
    const counts = screen.getByRole('list', { name: 'Listing counts' })
    expect(await within(counts).findByText('30')).toBeInTheDocument()
    expect(within(counts).getByText('listings')).toBeInTheDocument()
    expect(within(counts).getByText('14')).toBeInTheDocument()
    expect(within(counts).getByText('for sale')).toBeInTheDocument()
    expect(within(counts).getByText('16')).toBeInTheDocument()
    expect(within(counts).getByText('for rent')).toBeInTheDocument()
  })

  it('searches from the hero, opening the listings with those filters', async () => {
    renderAt('/')
    const form = screen.getByRole('search', { name: 'Search properties' })
    fireEvent.change(within(form).getByLabelText('Looking to'), {
      target: { value: 'rent' },
    })
    fireEvent.change(within(form).getByLabelText('Property type'), {
      target: { value: 'apartment' },
    })
    fireEvent.click(within(form).getByRole('button', { name: 'Search' }))
    expect(location()).toBe(
      '/properties?listing_type=rent&property_type=apartment',
    )
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Properties for rent',
      }),
    ).toBeInTheDocument()
  })

  it('searches everything when nothing is chosen', () => {
    renderAt('/')
    const form = screen.getByRole('search', { name: 'Search properties' })
    fireEvent.click(within(form).getByRole('button', { name: 'Search' }))
    expect(location()).toBe('/properties')
  })

  it('links to each property type with its count', async () => {
    renderAt('/')
    const section = screen.getByRole('region', {
      name: 'Browse by property type',
    })
    const houses = within(section).getByRole('link', { name: /^Houses/ })
    expect(houses).toHaveAttribute('href', '/properties?property_type=house')
    expect(
      await within(houses).findByText(/^\d+ listings?$/),
    ).toBeInTheDocument()
    expect(
      within(section).getByRole('link', { name: /^Land/ }),
    ).toHaveAttribute('href', '/properties?property_type=land')
    expect(within(section).getAllByRole('link')).toHaveLength(5)
  })

  it('shows the three newest listings and a link to all of them', async () => {
    renderAt('/')
    const section = screen.getByRole('region', { name: 'Latest listings' })
    expect(await within(section).findAllByRole('article')).toHaveLength(3)
    expect(
      within(section).getByRole('link', { name: 'View all properties' }),
    ).toHaveAttribute('href', '/properties')
  })

  it('explains how it works', () => {
    renderAt('/')
    const section = screen.getByRole('region', { name: 'How it works' })
    expect(within(section).getAllByRole('heading', { level: 3 })).toHaveLength(
      3,
    )
  })

  it('sends an old filtered home address to the listings page', async () => {
    renderAt('/?listing_type=sale&rooms=3')
    expect(location()).toBe('/properties?listing_type=sale&rooms=3')
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Properties for sale',
      }),
    ).toBeInTheDocument()
  })
})
