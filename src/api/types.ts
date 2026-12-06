export type ListingType = 'sale' | 'rent'
export type PropertyType = 'house' | 'apartment' | 'townhouse' | 'unit' | 'land'
export type PropertyStatus = 'available' | 'under_offer' | 'sold' | 'leased'

export interface Address {
  street: string
  suburb: string
  state: string
  postcode: string
}

export interface Property {
  id: number
  title: string
  description: string
  address: Address
  price: number
  discount_price: number | null
  rooms: number
  property_type: PropertyType
  listing_type: ListingType
  status: PropertyStatus
  listed_at: string
}

export interface Filters {
  listing_type?: ListingType
  property_type?: PropertyType
  min_rooms?: number
  min_price?: number
  max_price?: number
}

export type Sort = 'newest' | 'price_asc' | 'price_desc'

export interface PageResult<T> {
  items: T[]
  page: number
  totalPages: number
  totalCount: number
}

export interface User {
  id: number
  name: string
  email: string
  created_at?: string
  updated_at?: string
}

/** A logged-in session: the API token, when it expires, and who it is for. */
export interface Session {
  token: string
  expiresAt: string
  user: User
}

export interface PropertyUpdate {
  id: number
  price?: number
  discount_price?: number | null
  status?: PropertyStatus
  changed_at: string
}

/** Mirrors the API's error envelope: { error: { code, message, details } }. */
export class ApiError extends Error {
  code: string
  details: Record<string, string[]>
  /** The HTTP status, when the server answered. */
  status?: number
  /** Seconds to wait, from Retry-After on a 429. */
  retryAfter?: number

  constructor(
    code: string,
    message: string,
    details: Record<string, string[]> = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.details = details
  }
}
