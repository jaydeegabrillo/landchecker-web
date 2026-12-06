import { describe, expect, it } from 'vitest'
import type { Property } from '../api'
import { applyUpdate, describeUpdate } from './useLiveUpdates'

const p: Property = {
  id: 7,
  title: 'T',
  description: 'D',
  address: '1 A St',
  suburb_or_city: 'Richmond',
  price: 1000,
  discount_price: null,
  rooms: 2,
  property_type: 'house',
  listing_type: 'sale',
  status: 'available',
  latitude: null,
  longitude: null,
  images: [],
  cover_image_url: 'https://img.example.com/none.png',
  map_url: 'https://www.google.com/maps/search/?api=1&query=1+A+St%2C+Richmond',
  seller_id: 1,
  contact_name: 'Sam Seller',
  contact_email: 'sam@example.com',
  contact_phone: null,
  created_at: '2026-11-01T00:00:00Z',
  updated_at: '2026-11-01T00:00:00Z',
}
const at = '2026-12-06T10:00:00Z'

describe('describeUpdate', () => {
  it('reports a lower effective price as a price drop', () => {
    expect(
      describeUpdate(p, { id: 7, discount_price: 900, changed_at: at }),
    ).toBe('Price dropped')
  })
  it('reports a higher price as a price change', () => {
    expect(describeUpdate(p, { id: 7, price: 1100, changed_at: at })).toBe(
      'Price changed',
    )
  })
  it('reports status changes, and status wins over price', () => {
    expect(
      describeUpdate(p, { id: 7, status: 'under_offer', changed_at: at }),
    ).toBe('Now under offer')
    expect(describeUpdate(p, { id: 7, status: 'sold', changed_at: at })).toBe(
      'Now sold',
    )
    expect(describeUpdate(p, { id: 7, status: 'leased', changed_at: at })).toBe(
      'Now leased',
    )
    expect(
      describeUpdate(
        { ...p, status: 'under_offer' },
        { id: 7, status: 'available', price: 900, changed_at: at },
      ),
    ).toBe('Now available')
  })
  it('returns null when nothing visible changed', () => {
    expect(describeUpdate(p, { id: 7, price: 1000, changed_at: at })).toBeNull()
  })
})

describe('applyUpdate', () => {
  it('merges only the fields the update carries', () => {
    expect(applyUpdate(p, { id: 7, status: 'sold', changed_at: at })).toEqual({
      ...p,
      status: 'sold',
    })
    expect(
      applyUpdate(p, { id: 7, discount_price: 950, changed_at: at }),
    ).toEqual({
      ...p,
      discount_price: 950,
    })
  })
  it('returns the property unchanged without an update', () => {
    expect(applyUpdate(p, undefined)).toBe(p)
  })
})
