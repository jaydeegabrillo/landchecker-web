// Listings and the watchlist, from landchecker-api.
import { request } from './http'
import type {
  Filters,
  ListingType,
  PageResult,
  Property,
  PropertyType,
  Sort,
  WatchlistItem,
} from './types'

/** Results per page on the listings page: a 3 × 3 grid. */
export const PAGE_SIZE = 9
/** The API's largest page; the watchlist is read in one request. */
const WATCHLIST_PAGE = 100

interface ListReply<T> {
  data: T[]
  meta: { page: number; per_page: number; total: number; total_pages: number }
}

function propertiesQuery(
  filters: Filters,
  sort: Sort,
  page: number,
  perPage: number,
): string {
  const q = new URLSearchParams()
  if (filters.q) q.set('q', filters.q)
  if (filters.listing_type) q.set('listing_type', filters.listing_type)
  if (filters.property_type) q.set('property_type', filters.property_type)
  if (filters.min_rooms !== undefined)
    q.set('min_rooms', String(filters.min_rooms))
  if (filters.min_price !== undefined)
    q.set('min_price', String(filters.min_price))
  if (filters.max_price !== undefined)
    q.set('max_price', String(filters.max_price))
  q.set('sort', sort)
  q.set('page', String(page))
  q.set('per_page', String(perPage))
  return q.toString()
}

/**
 * GET /properties. A page past the end (an old link, or listings removed
 * since) shows the last page instead of an empty one.
 */
export async function listProperties(
  filters: Filters,
  sort: Sort,
  page: number,
  perPage = PAGE_SIZE,
): Promise<PageResult<Property>> {
  const get = (p: number) =>
    request<ListReply<Property>>(
      'GET',
      `/properties?${propertiesQuery(filters, sort, p, perPage)}`,
    )
  let reply = await get(page)
  const last = reply.meta.total_pages
  if (reply.data.length === 0 && last > 0 && page > last)
    reply = await get(last)
  return {
    items: reply.data,
    page: reply.meta.page,
    totalPages: Math.max(1, reply.meta.total_pages),
    totalCount: reply.meta.total,
  }
}

/** GET /properties/:id. A missing listing is an ApiError with code "not_found". */
export function getProperty(id: number): Promise<Property> {
  return request<Property>('GET', `/properties/${id}`)
}

/** GET /watchlist_items: the logged-in person's saved properties, newest first. */
export async function getWatchlist(token: string): Promise<WatchlistItem[]> {
  const reply = await request<ListReply<WatchlistItem>>(
    'GET',
    `/watchlist_items?per_page=${WATCHLIST_PAGE}`,
    { token },
  )
  return reply.data
}

export function addToWatchlist(
  token: string,
  propertyId: number,
): Promise<WatchlistItem> {
  return request<WatchlistItem>('POST', '/watchlist_items', {
    token,
    body: { property_id: propertyId },
  })
}

/** Takes the watchlist item's id, not the property's. */
export function removeFromWatchlist(
  token: string,
  itemId: number,
): Promise<void> {
  return request<void>('DELETE', `/watchlist_items/${itemId}`, { token })
}

/** Listings per page on "My listings": a 3-column grid, four rows. */
export const MY_LISTINGS_PAGE_SIZE = 12

/**
 * GET /users/:id/properties: the listings the logged-in person is the seller
 * of, in every status, newest first. Only your own id is allowed.
 */
export async function getMyListings(
  token: string,
  userId: number,
  page: number,
): Promise<PageResult<Property>> {
  const reply = await request<ListReply<Property>>(
    'GET',
    `/users/${userId}/properties?page=${page}&per_page=${MY_LISTINGS_PAGE_SIZE}`,
    { token },
  )
  return {
    items: reply.data,
    page: reply.meta.page,
    totalPages: reply.meta.total_pages,
    totalCount: reply.meta.total,
  }
}

/** The fields a seller fills in to list their own property. */
export interface NewProperty {
  title: string
  description: string
  listing_type: ListingType
  property_type: PropertyType
  price: number | null
  rooms: number | null
  address: string
  suburb_or_city: string
  contact_name: string
  /** null leaves it empty; at least one of email and phone is needed. */
  contact_email: string | null
  contact_phone: string | null
}

/** POST /properties: lists a property with the logged-in person as its seller. */
export function createProperty(
  token: string,
  property: NewProperty,
): Promise<Property> {
  return request<Property>('POST', '/properties', {
    token,
    body: { property },
  })
}
