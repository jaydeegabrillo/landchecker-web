import type { Filters, ListingType, PropertyType, Sort } from '../api'

const LISTING_TYPES: ListingType[] = ['sale', 'rent']
const PROPERTY_TYPES: PropertyType[] = [
  'house',
  'apartment',
  'townhouse',
  'unit',
  'land',
]
const SORTS: Sort[] = ['newest', 'price_asc', 'price_desc']

function oneOf<T extends string>(value: string | null, allowed: T[]) {
  return allowed.find((a) => a === value)
}

/** A whole number at least `min`, or undefined for anything else. */
function wholeNumber(value: string | null, min: number): number | undefined {
  if (value === null || !/^\d+$/.test(value)) return undefined
  const n = Number(value)
  return n >= min ? n : undefined
}

export interface ExploreState {
  filters: Filters
  sort: Sort
  page: number
}

/** Reads the explore page's state from the URL; invalid values mean "any". */
export function parseExploreParams(params: URLSearchParams): ExploreState {
  const filters: Filters = {}
  const listing = oneOf(params.get('listing_type'), LISTING_TYPES)
  if (listing) filters.listing_type = listing
  const type = oneOf(params.get('property_type'), PROPERTY_TYPES)
  if (type) filters.property_type = type
  const rooms = wholeNumber(params.get('rooms'), 1)
  if (rooms !== undefined) filters.min_rooms = rooms
  const min = wholeNumber(params.get('min_price'), 0)
  if (min !== undefined) filters.min_price = min
  const max = wholeNumber(params.get('max_price'), 0)
  if (max !== undefined) filters.max_price = max
  return {
    filters,
    sort: oneOf(params.get('sort'), SORTS) ?? 'newest',
    page: wholeNumber(params.get('page'), 1) ?? 1,
  }
}

/** Builds the query string, leaving out defaults ('' when all are default). */
export function buildExploreSearch(
  filters: Filters,
  sort: Sort,
  page: number,
): string {
  const params = new URLSearchParams()
  if (filters.listing_type) params.set('listing_type', filters.listing_type)
  if (filters.property_type) params.set('property_type', filters.property_type)
  if (filters.min_rooms !== undefined)
    params.set('rooms', String(filters.min_rooms))
  if (filters.min_price !== undefined)
    params.set('min_price', String(filters.min_price))
  if (filters.max_price !== undefined)
    params.set('max_price', String(filters.max_price))
  if (sort !== 'newest') params.set('sort', sort)
  if (page > 1) params.set('page', String(page))
  const text = params.toString()
  return text ? `?${text}` : ''
}
