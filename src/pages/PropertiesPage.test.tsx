import { act, fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  failBackend,
  listingRequestCount,
  pushPropertyUpdate,
  recoverBackend,
} from '../test/fakeBackend'
import {
  FakeIntersectionObserver,
  scrollToEnd,
} from '../test/fakeIntersectionObserver'
import { logInAsJane } from '../test/session'
import { renderAt } from '../test/renderApp'

async function cards() {
  await screen.findByText(/^Showing \d+ of \d+$/)
  return screen.queryAllByRole('article')
}

function priceOf(card: HTMLElement): number {
  const text = within(card).getByTestId('price').textContent ?? ''
  return Number(text.replace(/[^0-9]/g, ''))
}

function location() {
  return screen.getByTestId('location').textContent
}

describe('Properties page layout', () => {
  it.each([
    ['/properties', 'All properties'],
    ['/properties?sort=price_asc', 'All properties'],
    ['/properties?rooms=3', 'All properties'],
    ['/properties?listing_type=sale', 'Properties for sale'],
    ['/properties?listing_type=rent&page=2', 'Properties for rent'],
  ])('%s is headed "%s"', async (path, heading) => {
    renderAt(path)
    expect(
      screen.getByRole('heading', { level: 1, name: heading }),
    ).toBeInTheDocument()
    await cards()
  })

  it('keeps the filters in a sidebar, apart from the results', async () => {
    renderAt('/properties')
    await cards()
    const sidebar = screen.getByRole('complementary', { name: 'Filters' })
    expect(within(sidebar).getByLabelText('Listing type')).toBeInTheDocument()
    expect(within(sidebar).getByLabelText('Property type')).toBeInTheDocument()
    expect(within(sidebar).getByLabelText('Bedrooms')).toBeInTheDocument()
    expect(
      within(sidebar).getByRole('group', { name: 'Price' }),
    ).toBeInTheDocument()
    // Sorting belongs to the results, not the filters.
    expect(within(sidebar).queryByLabelText('Sort by')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Sort by')).toBeInTheDocument()
  })

  it('opens and closes the filters with a button on small screens', async () => {
    renderAt('/properties')
    await cards()
    const toggle = screen.getByRole('button', { name: /^Filters/ })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(
      document.getElementById(toggle.getAttribute('aria-controls')!),
    ).not.toHaveClass('hidden')
  })

  it('counts the active filters on the small-screen button', async () => {
    renderAt('/properties?listing_type=sale&rooms=3&sort=price_asc')
    await cards()
    expect(screen.getByRole('button', { name: /^Filters/ })).toHaveTextContent(
      'Filters (2)',
    )
  })

  it('offers Clear filters in the sidebar when filters are set, keeping the sort', async () => {
    renderAt('/properties?rooms=3&sort=price_asc')
    await cards()
    const sidebar = screen.getByRole('complementary', { name: 'Filters' })
    fireEvent.click(
      within(sidebar).getByRole('button', { name: 'Clear filters' }),
    )
    expect(await screen.findByText('Showing 9 of 30')).toBeInTheDocument()
    expect(location()).toBe('/properties?sort=price_asc')
    expect(
      screen.queryByRole('button', { name: 'Clear filters' }),
    ).not.toBeInTheDocument()
  })

  it('heads cards one level below the page heading', async () => {
    renderAt('/properties')
    const [first] = await cards()
    expect(within(first).getByRole('heading', { level: 2 })).toBeInTheDocument()
  })
})

describe('PropertiesPage', () => {
  it('loads and shows the first 9 of 30 properties', async () => {
    renderAt('/properties')
    expect(screen.getByRole('status')).toHaveTextContent('Loading properties…')
    expect(await cards()).toHaveLength(9)
    expect(screen.getByText('Showing 9 of 30')).toBeInTheDocument()
  })

  it('shows the details on a card, with the discount and original price', async () => {
    renderAt('/properties')
    const all = await cards()
    const card = all.find((c) =>
      within(c).queryByText('Character terrace in a leafy street'),
    )!
    expect(
      within(card).getByRole('link', {
        name: 'Character terrace in a leafy street',
      }),
    ).toHaveAttribute('href', '/properties/3')
    expect(within(card).getByTestId('price')).toHaveTextContent('$2,190,000')
    expect(within(card).getByText('$2,350,000').tagName).toBe('S')
    expect(within(card).getByText('3 bedrooms')).toBeInTheDocument()
    expect(within(card).getByText('Townhouse')).toBeInTheDocument()
    expect(within(card).getByText('For sale')).toBeInTheDocument()
    expect(within(card).getByText('Available')).toBeInTheDocument()
  })

  it('filters by listing type and keeps it in the URL', async () => {
    renderAt('/properties')
    await cards()
    fireEvent.change(screen.getByLabelText('Listing type'), {
      target: { value: 'rent' },
    })
    const all = await cards()
    expect(all.length).toBeGreaterThan(0)
    for (const c of all)
      expect(within(c).getByText('For rent')).toBeInTheDocument()
    expect(location()).toBe('/properties?listing_type=rent')
  })

  it('reads filters from the URL, starting at the top even with an old page number', async () => {
    renderAt('/properties?listing_type=rent&page=2')
    const all = await cards()
    expect(all).toHaveLength(9)
    expect(screen.getByText('Showing 9 of 16')).toBeInTheDocument()
    for (const c of all)
      expect(within(c).getByText('For rent')).toBeInTheDocument()
  })

  it('applies a price range from the slider on release, on the effective price', async () => {
    renderAt('/properties')
    await cards()
    const min = screen.getByRole('slider', { name: 'Minimum price' })
    fireEvent.change(min, { target: { value: '2000000' } })
    fireEvent.pointerUp(min)
    const max = screen.getByRole('slider', { name: 'Maximum price' })
    fireEvent.change(max, { target: { value: '2200000' } })
    fireEvent.pointerUp(max)
    const all = await cards()
    // The terrace's price is $2,350,000 but its discount price is $2,190,000.
    expect(
      all.some((c) =>
        within(c).queryByText('Character terrace in a leafy street'),
      ),
    ).toBe(true)
    for (const c of all) {
      expect(priceOf(c)).toBeGreaterThanOrEqual(2000000)
      expect(priceOf(c)).toBeLessThanOrEqual(2200000)
    }
    expect(location()).toBe('/properties?min_price=2000000&max_price=2200000')
  })

  it('shows the chosen range above the slider while dragging', async () => {
    renderAt('/properties')
    await cards()
    const group = screen.getByRole('group', { name: 'Price' })
    expect(group).toHaveTextContent('Any price')
    fireEvent.change(screen.getByRole('slider', { name: 'Minimum price' }), {
      target: { value: '2000000' },
    })
    expect(group).toHaveTextContent('$2M+')
    expect(location()).toBe('/properties')
  })

  it('speaks each handle as a full price, or no limit at the ends', async () => {
    renderAt('/properties?min_price=400000')
    await cards()
    expect(
      screen.getByRole('slider', { name: 'Minimum price' }),
    ).toHaveAttribute('aria-valuetext', '$400,000')
    expect(
      screen.getByRole('slider', { name: 'Maximum price' }),
    ).toHaveAttribute('aria-valuetext', 'No maximum')
  })

  it('uses a weekly scale for rentals and the sale scale otherwise', async () => {
    renderAt('/properties?listing_type=rent')
    await cards()
    const max = screen.getByRole('slider', { name: 'Maximum price' })
    expect(max).toHaveAttribute('max', '2000')
    expect(max).toHaveAttribute('step', '50')
    fireEvent.change(screen.getByLabelText('Listing type'), {
      target: { value: '' },
    })
    await cards()
    expect(
      screen.getByRole('slider', { name: 'Maximum price' }),
    ).toHaveAttribute('max', '3000000')
  })

  it('clears the price when the listing type changes', async () => {
    renderAt('/properties?min_price=500000')
    await cards()
    fireEvent.change(screen.getByLabelText('Listing type'), {
      target: { value: 'rent' },
    })
    expect(location()).toBe('/properties?listing_type=rent')
  })

  it('keeps the handles from crossing', async () => {
    renderAt('/properties?min_price=1000000&max_price=1500000')
    await cards()
    const min = screen.getByRole('slider', { name: 'Minimum price' })
    fireEvent.change(min, { target: { value: '2000000' } })
    expect(min).toHaveValue('1500000')
    const max = screen.getByRole('slider', { name: 'Maximum price' })
    fireEvent.change(max, { target: { value: '500000' } })
    expect(max).toHaveValue('1500000')
  })

  it('applies a keyboard change when the key is released', async () => {
    renderAt('/properties')
    await cards()
    const max = screen.getByRole('slider', { name: 'Maximum price' })
    fireEvent.change(max, { target: { value: '1000000' } })
    fireEvent.keyUp(max, { key: 'ArrowLeft' })
    expect(location()).toBe('/properties?max_price=1000000')
  })

  it('follows the address when it changes', async () => {
    renderAt('/properties?max_price=1000000')
    await cards()
    fireEvent.click(screen.getByRole('button', { name: 'Properties' }))
    fireEvent.click(screen.getByRole('link', { name: 'For sale' }))
    await cards()
    expect(screen.getByRole('slider', { name: 'Maximum price' })).toHaveValue(
      '3000000',
    )
    expect(screen.getByRole('group', { name: 'Price' })).toHaveTextContent(
      'Any price',
    )
  })

  it('applies an off-scale price from the address as typed', async () => {
    renderAt('/properties?max_price=5000000')
    await cards()
    expect(screen.getByRole('group', { name: 'Price' })).toHaveTextContent(
      'Up to $5M',
    )
    expect(screen.getByRole('slider', { name: 'Maximum price' })).toHaveValue(
      '3000000',
    )
    expect(location()).toBe('/properties?max_price=5000000')
  })

  it('explains a min price above the max price instead of searching', async () => {
    renderAt('/properties?min_price=900&max_price=500')
    expect(
      await screen.findByText('Min price must be less than max price.'),
    ).toBeInTheDocument()
    expect(screen.queryAllByRole('article')).toHaveLength(0)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('sorts by price, low to high', async () => {
    renderAt('/properties')
    await cards()
    fireEvent.change(screen.getByLabelText('Sort by'), {
      target: { value: 'price_asc' },
    })
    await screen.findByText('Showing 9 of 30')
    const prices = (await cards()).map(priceOf)
    expect(prices).toEqual([...prices].sort((a, b) => a - b))
    expect(location()).toBe('/properties?sort=price_asc')
  })

  it('has no page numbers', async () => {
    renderAt('/properties')
    await cards()
    expect(
      screen.queryByRole('navigation', { name: 'Pagination' }),
    ).not.toBeInTheDocument()
  })

  describe('infinite scroll', () => {
    it('loads the next 9 when the end of the list scrolls into view', async () => {
      renderAt('/properties')
      const first = await cards()
      expect(first).toHaveLength(9)
      await scrollToEnd()
      expect(screen.getByRole('status')).toHaveTextContent(
        'Loading more properties…',
      )
      expect(await screen.findByText('Showing 18 of 30')).toBeInTheDocument()
      const all = screen.getAllByRole('article')
      expect(all).toHaveLength(18)
      // The first 9 stay where they were, and the address does not change.
      expect(all.slice(0, 9)).toEqual(first)
      expect(location()).toBe('/properties')
    })

    it('keeps loading while the end stays in view, then says it is done', async () => {
      renderAt('/properties')
      await cards()
      act(() => FakeIntersectionObserver.keepInView())
      // Four pages, one after another: allow for a slow run.
      expect(
        await screen.findByText('Showing 30 of 30', {}, { timeout: 5000 }),
      ).toBeInTheDocument()
      expect(screen.getAllByRole('article')).toHaveLength(30)
      expect(screen.getByText("That's all 30 properties.")).toBeInTheDocument()
      expect(
        screen.queryByText('Loading more properties…'),
      ).not.toBeInTheDocument()
    })

    it('offers a retry when the next page fails to load', async () => {
      renderAt('/properties')
      await cards()
      failBackend()
      await scrollToEnd()
      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent("We couldn't load more properties.")
      // What was already loaded stays on screen.
      expect(screen.getAllByRole('article')).toHaveLength(9)
      recoverBackend()
      fireEvent.click(within(alert).getByRole('button', { name: 'Try again' }))
      expect(await screen.findByText('Showing 18 of 30')).toBeInTheDocument()
    })

    it('starts again from the top when the filters change', async () => {
      renderAt('/properties')
      await cards()
      await scrollToEnd()
      await screen.findByText('Showing 18 of 30')
      fireEvent.change(screen.getByLabelText('Listing type'), {
        target: { value: 'rent' },
      })
      expect(await screen.findByText('Showing 9 of 16')).toBeInTheDocument()
      expect(screen.getAllByRole('article')).toHaveLength(9)
    })

    it('brings back the loaded results and scroll position on Back to results', async () => {
      const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
      renderAt('/properties')
      await cards()
      await scrollToEnd()
      await screen.findByText('Showing 18 of 30')
      const twelfth = screen.getAllByRole('article')[11]
      Object.defineProperty(window, 'scrollY', {
        value: 1200,
        configurable: true,
      })
      try {
        fireEvent.click(
          within(twelfth).getByRole('heading').querySelector('a')!,
        )
        fireEvent.click(
          await screen.findByRole('link', { name: /Back to results/ }),
        )
      } finally {
        // Back to jsdom's own value.
        delete (window as { scrollY?: number }).scrollY
      }
      expect(screen.getByText('Showing 18 of 30')).toBeInTheDocument()
      expect(screen.getAllByRole('article')).toHaveLength(18)
      expect(scrollTo).toHaveBeenCalledWith(0, 1200)
    })
  })

  describe('search box', () => {
    it('finds listings by suburb, title or address and keeps the text in the URL', async () => {
      renderAt('/properties')
      await screen.findByText('Showing 9 of 30')
      fireEvent.change(screen.getByRole('searchbox', { name: 'Search' }), {
        target: { value: 'paddington' },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Search' }))

      await screen.findByText('Showing 2 of 2')
      for (const c of screen.getAllByRole('article'))
        expect(within(c).getByText(/Paddington/)).toBeInTheDocument()
      expect(location()).toBe('/properties?q=paddington')
    })

    it('reads the search from the URL into the box', async () => {
      renderAt('/properties?q=paddington')
      await screen.findByText('Showing 2 of 2')
      expect(screen.getByRole('searchbox', { name: 'Search' })).toHaveValue(
        'paddington',
      )
    })
  })

  describe('remembered searches', () => {
    const listingType = (value: string) =>
      fireEvent.change(screen.getByLabelText('Listing type'), {
        target: { value },
      })

    it('shows a search seen before straight away, without asking the API again', async () => {
      renderAt('/properties')
      await screen.findByText('Showing 9 of 30')
      listingType('rent')
      await screen.findByText('Showing 9 of 16')
      const asked = listingRequestCount()

      listingType('')
      expect(screen.getByText('Showing 9 of 30')).toBeInTheDocument()
      expect(screen.queryByText('Loading properties…')).not.toBeInTheDocument()
      expect(listingRequestCount()).toBe(asked)
    })

    it('keeps the pages already scrolled through', async () => {
      renderAt('/properties')
      await screen.findByText('Showing 9 of 30')
      await scrollToEnd()
      await screen.findByText('Showing 18 of 30')
      listingType('rent')
      await screen.findByText('Showing 9 of 16')

      listingType('')
      expect(screen.getByText('Showing 18 of 30')).toBeInTheDocument()
      expect(screen.getAllByRole('article')).toHaveLength(18)
    })

    it('asks the API again once a remembered search is 5 minutes old', async () => {
      const start = Date.now()
      const now = vi.spyOn(Date, 'now').mockReturnValue(start)
      renderAt('/properties')
      await screen.findByText('Showing 9 of 30')
      listingType('rent')
      await screen.findByText('Showing 9 of 16')
      const asked = listingRequestCount()

      now.mockReturnValue(start + 5 * 60_000 + 1)
      listingType('')
      expect(screen.getByText('Loading properties…')).toBeInTheDocument()
      await screen.findByText('Showing 9 of 30')
      expect(listingRequestCount()).toBe(asked + 1)
    })
  })

  it('shows an empty state with a way to clear filters', async () => {
    renderAt('/properties?property_type=land&rooms=5')
    expect(
      await screen.findByText('No properties match your filters.'),
    ).toBeInTheDocument()
    const clearButtons = screen.getAllByRole('button', {
      name: 'Clear filters',
    })
    fireEvent.click(clearButtons[clearButtons.length - 1])
    expect(await screen.findByText('Showing 9 of 30')).toBeInTheDocument()
    expect(location()).toBe('/properties')
  })

  it('shows an error state with a retry when the API fails', async () => {
    failBackend()
    renderAt('/properties')
    const alert = await screen.findByRole('alert')
    expect(
      within(alert).getByRole('button', { name: 'Try again' }),
    ).toBeInTheDocument()
  })

  it('sends a logged-out visitor to log in from the heart, then back', async () => {
    renderAt('/properties?listing_type=rent')
    const [first] = await cards()
    fireEvent.click(
      within(first).getByRole('button', { name: 'Add to watchlist' }),
    )
    expect(
      screen.getByRole('heading', { level: 1, name: 'Log in' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Log in to save properties to your watchlist.'),
    ).toBeInTheDocument()
  })

  it('saves to the watchlist from a card without opening the property', async () => {
    logInAsJane()
    renderAt('/properties')
    const [first] = await cards()
    fireEvent.click(
      within(first).getByRole('button', { name: 'Add to watchlist' }),
    )
    expect(
      await within(first).findByRole('button', {
        name: 'Remove from watchlist',
      }),
    ).toHaveAttribute('aria-pressed', 'true')
    const watchlistLink = screen.getByRole('link', { name: /^Watchlist/ })
    expect(within(watchlistLink).getByText('1')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: 'All properties' }),
    ).toBeInTheDocument()
    expect(location()).toBe('/properties')
  })

  it('shows live updates on the matching card and ignores others', async () => {
    renderAt('/properties')
    const all = await cards()
    const target = all.find((c) =>
      within(c).queryByText('Sunlit family home near the park'),
    )!
    act(() => {
      pushPropertyUpdate({
        id: 999,
        status: 'sold',
        changed_at: '2026-12-06T10:00:00Z',
      })
      pushPropertyUpdate({
        id: 1,
        status: 'under_offer',
        changed_at: '2026-12-06T10:00:00Z',
      })
    })
    expect(within(target).getByText('Now under offer')).toBeInTheDocument()
    expect(within(target).getByText('Under offer')).toBeInTheDocument()
  })

  it('keeps keyboard focus on a filter after changing it', async () => {
    renderAt('/properties')
    await cards()
    const select = screen.getByLabelText('Listing type')
    select.focus()
    fireEvent.change(select, { target: { value: 'sale' } })
    await cards()
    expect(location()).toBe('/properties?listing_type=sale')
    expect(document.activeElement).toBe(screen.getByLabelText('Listing type'))
  })

  it('keeps a live badge after the results reload', async () => {
    renderAt('/properties')
    await cards()
    act(() => {
      pushPropertyUpdate({
        id: 1,
        status: 'under_offer',
        changed_at: '2026-12-06T10:00:00Z',
      })
    })
    fireEvent.change(screen.getByLabelText('Property type'), {
      target: { value: 'house' },
    })
    const all = await cards()
    const target = all.find((c) =>
      within(c).queryByText('Sunlit family home near the park'),
    )!
    expect(within(target).getByText('Now under offer')).toBeInTheDocument()
  })

  it('keeps a live badge when opening the property', async () => {
    renderAt('/properties')
    const all = await cards()
    const target = all.find((c) =>
      within(c).queryByText('Sunlit family home near the park'),
    )!
    act(() => {
      pushPropertyUpdate({
        id: 1,
        discount_price: 1400000,
        changed_at: '2026-12-06T10:00:00Z',
      })
    })
    fireEvent.click(
      within(target).getByRole('link', {
        name: 'Sunlit family home near the park',
      }),
    )
    await screen.findByRole('heading', {
      level: 1,
      name: 'Sunlit family home near the park',
    })
    expect(screen.getByText('Price dropped')).toBeInTheDocument()
  })
})
