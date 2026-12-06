export type ListingType = 'sale' | 'rent'
export type PropertyType = 'house' | 'apartment' | 'townhouse' | 'unit' | 'land'
export type PropertyStatus = 'available' | 'under_offer' | 'sold' | 'leased'

export interface PropertyImage {
  id: number
  url: string
  alt_text: string | null
  position: number
}

/** A listing as GET /properties returns it. */
export interface Property {
  id: number
  title: string
  description: string | null
  /** The street address, e.g. "14 Lennox St". */
  address: string
  suburb_or_city: string
  price: number
  discount_price: number | null
  rooms: number
  property_type: PropertyType
  listing_type: ListingType
  status: PropertyStatus
  latitude: number | null
  longitude: number | null
  /** In display order; may be empty. */
  images: PropertyImage[]
  /** The first image, or the API's placeholder when there are none. */
  cover_image_url: string
  /** Google Maps link: pins latitude/longitude when set, else searches the address. */
  map_url: string
  /** The user who listed it (only they can edit it); null for e.g. an agency listing. */
  seller_id: number | null
  /** Who to contact; at least one of email and phone is set. */
  contact_name: string
  contact_email: string | null
  contact_phone: string | null
  created_at: string
  updated_at: string
}

/** A saved property, as GET /watchlist_items returns it. */
export interface WatchlistItem {
  id: number
  created_at: string
  property: Property
}

export interface Filters {
  /** Words to find in the title, address or suburb. */
  q?: string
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
