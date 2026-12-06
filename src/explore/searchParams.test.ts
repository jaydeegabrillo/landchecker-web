import { describe, expect, it } from 'vitest'
import { buildExploreSearch, parseExploreParams } from './searchParams'

describe('explore search params', () => {
  it('round-trips every filter and the sort', () => {
    const search = buildExploreSearch(
      {
        listing_type: 'rent',
        property_type: 'apartment',
        min_rooms: 2,
        min_price: 400,
        max_price: 900,
      },
      'price_asc',
    )
    expect(search).toBe(
      '?listing_type=rent&property_type=apartment&rooms=2&min_price=400&max_price=900&sort=price_asc',
    )
    expect(parseExploreParams(new URLSearchParams(search))).toEqual({
      filters: {
        listing_type: 'rent',
        property_type: 'apartment',
        min_rooms: 2,
        min_price: 400,
        max_price: 900,
      },
      sort: 'price_asc',
    })
  })
  it('treats invalid values as "any" and the defaults', () => {
    const params = new URLSearchParams(
      '?rooms=abc&sort=bogus&listing_type=boat&property_type=castle&min_price=-5&max_price=x',
    )
    expect(parseExploreParams(params)).toEqual({
      filters: {},
      sort: 'newest',
    })
  })
  it('ignores a page number left over from older links', () => {
    expect(
      parseExploreParams(new URLSearchParams('?listing_type=sale&page=3')),
    ).toEqual({ filters: { listing_type: 'sale' }, sort: 'newest' })
  })
  it('keeps the search text, trimmed, and drops it when blank', () => {
    expect(buildExploreSearch({ q: 'richmond' }, 'newest')).toBe('?q=richmond')
    expect(
      parseExploreParams(new URLSearchParams('?q=%20river%20view%20')),
    ).toEqual({ filters: { q: 'river view' }, sort: 'newest' })
    expect(parseExploreParams(new URLSearchParams('?q=%20%20'))).toEqual({
      filters: {},
      sort: 'newest',
    })
  })
  it('omits defaults when building', () => {
    expect(buildExploreSearch({}, 'newest')).toBe('')
  })
})
