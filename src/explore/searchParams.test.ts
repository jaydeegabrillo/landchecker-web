import { describe, expect, it } from 'vitest'
import { buildExploreSearch, parseExploreParams } from './searchParams'

describe('explore search params', () => {
  it('round-trips every filter, the sort and the page', () => {
    const search = buildExploreSearch(
      {
        listing_type: 'rent',
        property_type: 'apartment',
        min_rooms: 2,
        min_price: 400,
        max_price: 900,
      },
      'price_asc',
      2,
    )
    expect(search).toBe(
      '?listing_type=rent&property_type=apartment&rooms=2&min_price=400&max_price=900&sort=price_asc&page=2',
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
      page: 2,
    })
  })
  it('treats invalid values as "any" and the defaults', () => {
    const params = new URLSearchParams(
      '?rooms=abc&sort=bogus&listing_type=boat&property_type=castle&min_price=-5&max_price=x&page=-2',
    )
    expect(parseExploreParams(params)).toEqual({
      filters: {},
      sort: 'newest',
      page: 1,
    })
  })
  it('omits defaults when building', () => {
    expect(buildExploreSearch({}, 'newest', 1)).toBe('')
  })
})
