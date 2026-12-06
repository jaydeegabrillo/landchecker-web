// A stand-in for landchecker-api's listing and watchlist endpoints, so page
// tests run against realistic replies. mockApi falls back to it for any
// /properties or /watchlist_items request a test does not stub itself.
import type {
  Property,
  PropertyUpdate,
  Sort,
  WatchlistItem,
} from '../api/types'
import { effectivePrice } from '../lib/price'
import { FakeWebSocket } from './fakeWebSocket'
import type { Call, Reply } from './mockApi'
import { sampleProperties } from './sampleProperties'

/** The token seedSession stores, and the only one the watchlist accepts. */
export const TOKEN = 'tok-123'
const UPDATES = JSON.stringify({ channel: 'PropertyUpdatesChannel' })

let store: Property[] = []
let watchlist: WatchlistItem[] = []
let nextItemId = 1
let failing = false
let listingRequests = 0

export function resetBackend() {
  store = structuredClone(sampleProperties)
  watchlist = []
  nextItemId = 1
  failing = false
  listingRequests = 0
}
resetBackend()

/** How many times GET /properties (the search) has been asked for. */
export function listingRequestCount() {
  return listingRequests
}

/** Every listing and watchlist request fails with a 500 from now on. */
export function failBackend() {
  failing = true
}

/** Requests work again after failBackend. */
export function recoverBackend() {
  failing = false
}

/** Saves a property to the logged-in person's watchlist, as if done earlier. */
export function seedWatchlist(...propertyIds: number[]) {
  for (const id of propertyIds) save(id)
}

function save(propertyId: number): WatchlistItem {
  const item: WatchlistItem = {
    id: nextItemId++,
    created_at: new Date().toISOString(),
    property: structuredClone(store.find((p) => p.id === propertyId)!),
  }
  watchlist = [item, ...watchlist]
  return item
}

/**
 * Applies a change to a listing and broadcasts it on PropertyUpdatesChannel,
 * as the API does after PATCH /properties/:id. Call inside act().
 */
export function pushPropertyUpdate(update: PropertyUpdate) {
  const p = store.find((x) => x.id === update.id)
  if (p) {
    if (update.price !== undefined) p.price = update.price
    if (update.discount_price !== undefined)
      p.discount_price = update.discount_price
    if (update.status !== undefined) p.status = update.status
  }
  for (const ws of FakeWebSocket.instances) {
    if (ws.closed || ws.url.includes('token=')) continue
    if (
      !ws.sent.some(
        (m) => (m as { identifier?: string }).identifier === UPDATES,
      )
    ) {
      ws.open()
      ws.receive({ type: 'welcome' })
    }
    ws.receive({ identifier: UPDATES, message: update })
  }
}

const notFound: Reply = {
  status: 404,
  body: { error: { code: 'not_found', message: 'Not found' } },
}

const comparators: Record<Sort, (a: Property, b: Property) => number> = {
  newest: (a, b) => b.created_at.localeCompare(a.created_at) || a.id - b.id,
  price_asc: (a, b) => effectivePrice(a) - effectivePrice(b) || a.id - b.id,
  price_desc: (a, b) => effectivePrice(b) - effectivePrice(a) || b.id - a.id,
}

function listProperties(q: URLSearchParams): Reply {
  listingRequests++
  const num = (name: string) => (q.has(name) ? Number(q.get(name)) : undefined)
  const minRooms = num('min_rooms')
  const minPrice = num('min_price')
  const maxPrice = num('max_price')
  const text = q.get('q')?.toLowerCase()
  const matches = (p: Property) =>
    !text ||
    [p.title, p.address, p.suburb_or_city].some((s) =>
      s.toLowerCase().includes(text),
    )
  const all = store
    .filter(
      (p) =>
        (!q.get('listing_type') || p.listing_type === q.get('listing_type')) &&
        (!q.get('property_type') ||
          p.property_type === q.get('property_type')) &&
        (minRooms === undefined || p.rooms >= minRooms) &&
        (minPrice === undefined || effectivePrice(p) >= minPrice) &&
        (maxPrice === undefined || effectivePrice(p) <= maxPrice) &&
        matches(p),
    )
    .sort(comparators[(q.get('sort') as Sort) ?? 'newest'])
  const page = num('page') ?? 1
  const perPage = num('per_page') ?? 20
  return {
    body: {
      data: all.slice((page - 1) * perPage, page * perPage),
      meta: {
        page,
        per_page: perPage,
        total: all.length,
        total_pages: Math.ceil(all.length / perPage),
      },
    },
  }
}

/** GET /users/:id/properties: jane's own listings (any other id is 403). */
function myListings(call: Call, userId: number, q: URLSearchParams): Reply {
  if (call.headers.get('Authorization') !== `Bearer ${TOKEN}`)
    return {
      status: 401,
      body: { error: { code: 'unauthenticated', message: 'Please log in' } },
    }
  if (userId !== 7)
    return {
      status: 403,
      body: {
        error: {
          code: 'forbidden',
          message: 'You can only see your own listings',
        },
      },
    }
  const mine = store
    .filter((p) => p.seller_id === userId)
    .sort(comparators.newest)
  const page = Number(q.get('page') ?? 1)
  const perPage = Number(q.get('per_page') ?? 20)
  return {
    body: {
      data: mine.slice((page - 1) * perPage, page * perPage),
      meta: {
        page,
        per_page: perPage,
        total: mine.length,
        total_pages: Math.ceil(mine.length / perPage),
      },
    },
  }
}

/** The reply for a listing or watchlist request, or undefined for other paths. */
export function handleBackend(
  call: Call,
  query: URLSearchParams,
): Reply | undefined {
  const isListing = call.path.startsWith('/properties')
  const isWatchlist = call.path.startsWith('/watchlist_items')
  const mine = call.path.match(/^\/users\/(\d+)\/properties$/)
  if (!isListing && !isWatchlist && !mine) return undefined
  if (failing)
    return {
      status: 500,
      body: { error: { code: 'server_error', message: 'Server error' } },
    }
  if (mine && call.method === 'GET')
    return myListings(call, Number(mine[1]), query)
  if (mine) return notFound

  if (call.method === 'GET' && call.path === '/properties')
    return listProperties(query)
  const one = call.path.match(/^\/properties\/(\d+)$/)
  if (call.method === 'GET' && one) {
    const p = store.find((x) => x.id === Number(one[1]))
    return p ? { body: p } : notFound
  }

  if (!isWatchlist) return notFound
  if (call.headers.get('Authorization') !== `Bearer ${TOKEN}`)
    return {
      status: 401,
      body: { error: { code: 'unauthenticated', message: 'Please log in' } },
    }
  if (call.method === 'GET' && call.path === '/watchlist_items')
    return {
      body: {
        data: watchlist,
        meta: {
          page: 1,
          per_page: 100,
          total: watchlist.length,
          total_pages: watchlist.length ? 1 : 0,
        },
      },
    }
  if (call.method === 'POST' && call.path === '/watchlist_items') {
    const id = (call.body as { property_id: number }).property_id
    if (!store.some((p) => p.id === id)) return notFound
    if (watchlist.some((i) => i.property.id === id))
      return {
        status: 422,
        body: {
          error: {
            code: 'validation_failed',
            message: 'Validation failed',
            details: { property_id: ['is already in the watchlist'] },
          },
        },
      }
    return { status: 201, body: save(id) }
  }
  const item = call.path.match(/^\/watchlist_items\/(\d+)$/)
  if (call.method === 'DELETE' && item) {
    const before = watchlist.length
    watchlist = watchlist.filter((i) => i.id !== Number(item[1]))
    return watchlist.length < before ? { status: 204 } : notFound
  }
  return notFound
}
