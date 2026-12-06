import { describe, expect, it } from 'vitest'
import { seedWatchlist } from '../test/fakeBackend'
import { mockApi } from '../test/mockApi'
import { sampleProperties } from '../test/sampleProperties'
import {
  addToWatchlist,
  getProperty,
  getWatchlist,
  listProperties,
  removeFromWatchlist,
} from './propertiesApi'
import { ApiError } from './types'

const page = (data: unknown[], meta: object) => ({ body: { data, meta } })

describe('listProperties', () => {
  it('sends the filters, sort and a page of 9 as the API names them', async () => {
    const { calls } = mockApi({})
    await listProperties(
      {
        listing_type: 'rent',
        property_type: 'unit',
        min_rooms: 2,
        min_price: 400,
        max_price: 800,
      },
      'price_asc',
      2,
    )
    expect(Object.fromEntries(calls[0].query)).toEqual({
      listing_type: 'rent',
      property_type: 'unit',
      min_rooms: '2',
      min_price: '400',
      max_price: '800',
      sort: 'price_asc',
      page: '2',
      per_page: '9',
    })
    expect(calls[0].headers.get('Authorization')).toBeNull()
  })

  it('turns the data and meta envelope into a page result', async () => {
    const items = sampleProperties.slice(0, 2)
    mockApi({
      'GET /properties': page(items, {
        page: 1,
        per_page: 9,
        total: 2,
        total_pages: 1,
      }),
    })
    expect(await listProperties({}, 'newest', 1)).toEqual({
      items,
      page: 1,
      totalPages: 1,
      totalCount: 2,
    })
  })

  it('asks for the last page when the page asked for is past the end', async () => {
    const { calls } = mockApi({})
    const r = await listProperties({}, 'newest', 99)
    expect(calls.map((c) => c.query.get('page'))).toEqual(['99', '4'])
    expect(r.page).toBe(4)
    expect(r.items).toHaveLength(3)
  })

  it('reports one page, not zero, when nothing matches', async () => {
    mockApi({
      'GET /properties': page([], {
        page: 1,
        per_page: 9,
        total: 0,
        total_pages: 0,
      }),
    })
    expect(await listProperties({}, 'newest', 1)).toMatchObject({
      items: [],
      totalPages: 1,
      totalCount: 0,
    })
  })
})

describe('getProperty', () => {
  it('returns the listing', async () => {
    expect((await getProperty(3)).title).toBe(sampleProperties[2].title)
  })

  it('rejects a missing listing with code not_found', async () => {
    await expect(getProperty(404)).rejects.toMatchObject({
      code: 'not_found',
      status: 404,
    })
  })
})

describe('watchlist', () => {
  it('reads the whole watchlist in one request, with the token', async () => {
    seedWatchlist(3)
    const { calls } = mockApi({})
    const items = await getWatchlist('tok-123')
    expect(items.map((i) => i.property.id)).toEqual([3])
    expect(calls[0].query.get('per_page')).toBe('100')
    expect(calls[0].headers.get('Authorization')).toBe('Bearer tok-123')
  })

  it('saves by property id and removes by watchlist item id', async () => {
    const { calls } = mockApi({})
    const item = await addToWatchlist('tok-123', 5)
    expect(calls[0].body).toEqual({ property_id: 5 })
    expect(item.property.id).toBe(5)
    await removeFromWatchlist('tok-123', item.id)
    expect(calls[1]).toMatchObject({
      method: 'DELETE',
      path: `/watchlist_items/${item.id}`,
    })
    expect(await getWatchlist('tok-123')).toEqual([])
  })

  it('rejects a bad token with a 401', async () => {
    const err = await getWatchlist('nope').catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect((err as ApiError).status).toBe(401)
  })
})
