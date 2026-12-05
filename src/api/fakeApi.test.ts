import { describe, expect, it, vi } from 'vitest'
import { effectivePrice } from '../lib/price'
import {
  addToWatchlist,
  ApiError,
  getProperty,
  getWatchlist,
  listProperties,
  login,
  register,
  removeFromWatchlist,
  subscribeToPropertyUpdates,
  type PropertyUpdate,
} from '.'
import { configureFakeApi, pushFakeUpdate } from './fakeApi'
import { sampleProperties } from './sampleProperties'

function simulateError() {
  window.history.pushState({}, '', '/?simulate=error')
}

describe('sample data', () => {
  it('has 30 varied listings with valid discounts', () => {
    expect(sampleProperties).toHaveLength(30)
    expect(new Set(sampleProperties.map((p) => p.id))).toEqual(
      new Set(Array.from({ length: 30 }, (_, i) => i + 1)),
    )
    const count = (pred: (p: (typeof sampleProperties)[number]) => boolean) =>
      sampleProperties.filter(pred).length
    expect(count((p) => p.listing_type === 'rent')).toBeGreaterThanOrEqual(12)
    expect(count((p) => p.listing_type === 'sale')).toBeGreaterThanOrEqual(12)
    for (const t of ['house', 'apartment', 'townhouse', 'unit', 'land']) {
      expect(count((p) => p.property_type === t)).toBeGreaterThan(0)
    }
    for (const s of ['available', 'under_offer', 'sold', 'leased']) {
      expect(count((p) => p.status === s)).toBeGreaterThan(0)
    }
    expect(count((p) => p.discount_price !== null)).toBeGreaterThanOrEqual(4)
    for (const p of sampleProperties) {
      if (p.discount_price !== null)
        expect(p.discount_price).toBeLessThan(p.price)
    }
  })
})

describe('listProperties', () => {
  it('returns the first page of 9, newest first', async () => {
    const r = await listProperties({}, 'newest', 1)
    expect(r.items).toHaveLength(9)
    expect(r.totalCount).toBe(30)
    expect(r.totalPages).toBe(4)
    expect(r.page).toBe(1)
    const dates = r.items.map((p) => p.listed_at)
    expect(dates).toEqual([...dates].sort().reverse())
  })
  it('filters by listing type, property type and minimum rooms', async () => {
    const rent = await listProperties({ listing_type: 'rent' }, 'newest', 1)
    expect(rent.items.every((p) => p.listing_type === 'rent')).toBe(true)
    const flats = await listProperties(
      { property_type: 'apartment' },
      'newest',
      1,
    )
    expect(flats.totalCount).toBeGreaterThan(0)
    expect(flats.items.every((p) => p.property_type === 'apartment')).toBe(true)
    const big = await listProperties({ min_rooms: 3 }, 'newest', 1)
    expect(big.items.every((p) => p.rooms >= 3)).toBe(true)
  })
  it('filters the price range on the effective price', async () => {
    const d = sampleProperties.find((p) => p.discount_price !== null)!
    const r = await listProperties(
      {
        listing_type: d.listing_type,
        min_price: d.discount_price!,
        max_price: d.discount_price!,
      },
      'newest',
      1,
    )
    expect(r.items.map((p) => p.id)).toContain(d.id)
    for (const p of r.items) {
      expect(effectivePrice(p)).toBe(d.discount_price)
    }
  })
  it('sorts by effective price both ways', async () => {
    const all = await listProperties({}, 'price_asc', 1)
    const asc = all.items.map(effectivePrice)
    expect(asc).toEqual([...asc].sort((a, b) => a - b))
    const desc = (await listProperties({}, 'price_desc', 1)).items.map(
      effectivePrice,
    )
    expect(desc).toEqual([...desc].sort((a, b) => b - a))
  })
  it('clamps a page past the end to the last page', async () => {
    const r = await listProperties({}, 'newest', 99)
    expect(r.page).toBe(4)
    expect(r.items).toHaveLength(3)
  })
  it('returns an empty first page when nothing matches', async () => {
    const r = await listProperties(
      { property_type: 'land', min_rooms: 5 },
      'newest',
      1,
    )
    expect(r).toEqual({ items: [], page: 1, totalPages: 1, totalCount: 0 })
  })
})

describe('getProperty', () => {
  it('resolves an existing property', async () => {
    expect((await getProperty(3)).id).toBe(3)
  })
  it('rejects an unknown id with not_found', async () => {
    await expect(getProperty(999)).rejects.toMatchObject({
      code: 'not_found',
    })
    await expect(getProperty(999)).rejects.toBeInstanceOf(ApiError)
  })
})

describe('watchlist', () => {
  it('adds, lists in order, de-duplicates and removes', async () => {
    expect(await getWatchlist()).toEqual([])
    await addToWatchlist(3)
    await addToWatchlist(5)
    await addToWatchlist(3)
    expect((await getWatchlist()).map((p) => p.id)).toEqual([3, 5])
    await removeFromWatchlist(3)
    expect((await getWatchlist()).map((p) => p.id)).toEqual([5])
  })
})

describe('auth', () => {
  it('rejects the password "wrong" with invalid_credentials', async () => {
    await expect(login('a@b.co', 'wrong')).rejects.toMatchObject({
      code: 'invalid_credentials',
      message: 'Invalid email or password',
    })
  })
  it('logs in with any other password', async () => {
    expect((await login('a@b.co', 'secret')).email).toBe('a@b.co')
  })
  it('rejects a taken email on register', async () => {
    await expect(
      register('Ann', 'taken@example.com', 'longenough'),
    ).rejects.toMatchObject({
      details: { email: ['has already been taken'] },
    })
  })
  it('registers other emails', async () => {
    const u = await register('Ann', 'ann@example.com', 'longenough')
    expect(u).toMatchObject({ name: 'Ann', email: 'ann@example.com' })
  })
})

describe('simulate=error', () => {
  it('makes every call fail', async () => {
    simulateError()
    await expect(listProperties({}, 'newest', 1)).rejects.toBeInstanceOf(
      ApiError,
    )
    await expect(getProperty(3)).rejects.toBeInstanceOf(ApiError)
    await expect(getWatchlist()).rejects.toBeInstanceOf(ApiError)
    await expect(login('a@b.co', 'secret')).rejects.toBeInstanceOf(ApiError)
  })
})

describe('live updates', () => {
  const update: PropertyUpdate = {
    id: 2,
    status: 'under_offer',
    changed_at: '2026-12-06T10:00:00Z',
  }
  it('delivers pushed updates to subscribers until they unsubscribe', () => {
    const a = vi.fn()
    const b = vi.fn()
    const offA = subscribeToPropertyUpdates(a)
    const offB = subscribeToPropertyUpdates(b)
    pushFakeUpdate(update)
    expect(a).toHaveBeenCalledWith(update)
    expect(b).toHaveBeenCalledWith(update)
    offA()
    pushFakeUpdate(update)
    expect(a).toHaveBeenCalledTimes(1)
    expect(b).toHaveBeenCalledTimes(2)
    offB()
  })
  it('sends scheduled updates after their delay, not after unsubscribe', () => {
    vi.useFakeTimers()
    configureFakeApi({ scheduledUpdates: [{ afterMs: 1000, update }] })
    const cb = vi.fn()
    const off = subscribeToPropertyUpdates(cb)
    vi.advanceTimersByTime(999)
    expect(cb).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(cb).toHaveBeenCalledWith(update)
    off()
    const late = vi.fn()
    const off2 = subscribeToPropertyUpdates(late)
    off2()
    vi.advanceTimersByTime(5000)
    expect(late).not.toHaveBeenCalled()
  })
})
