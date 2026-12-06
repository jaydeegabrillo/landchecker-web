import { describe, expect, it } from 'vitest'
import type { Property } from '../api'
import { effectivePrice, formatPrice } from './price'

const base: Property = {
  id: 1,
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

describe('effectivePrice', () => {
  it('uses the discount price when there is one', () => {
    expect(effectivePrice({ ...base, discount_price: 900 })).toBe(900)
  })
  it('uses the price otherwise', () => {
    expect(effectivePrice(base)).toBe(1000)
  })
})

describe('formatPrice', () => {
  it('formats sale prices as whole dollars', () => {
    expect(formatPrice(1250000, 'sale')).toBe('$1,250,000')
  })
  it('formats rent prices per week', () => {
    expect(formatPrice(650, 'rent')).toBe('$650 /week')
  })
})
