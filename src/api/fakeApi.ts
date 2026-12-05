// A stand-in for the Rails API while the backend is being built.
// Every function is shaped like the endpoint it will become, so wiring the
// real API means replacing this module and nothing else.
// Demo triggers: password "wrong", email "taken@example.com", and
// "simulate=error" in the address bar (makes every call fail).

import { sampleProperties } from './sampleProperties'
import {
  ApiError,
  type Filters,
  type PageResult,
  type Property,
  type PropertyUpdate,
  type Sort,
  type User,
} from './types'
import { effectivePrice } from '../lib/price'

export const PAGE_SIZE = 9

interface ScheduledUpdate {
  afterMs: number
  update: PropertyUpdate
}

const DEFAULT_DELAY_MS = 300
const DEFAULT_SCHEDULE: ScheduledUpdate[] = [
  {
    afterMs: 4000,
    update: { id: 2, discount_price: 720, changed_at: '' },
  },
  {
    afterMs: 8000,
    update: { id: 4, status: 'under_offer', changed_at: '' },
  },
]

let delayMs = DEFAULT_DELAY_MS
let schedule = DEFAULT_SCHEDULE
let store: Property[] = cloneSample()
let watchlist: number[] = []
let nextUserId = 1
const subscribers = new Set<(u: PropertyUpdate) => void>()

function cloneSample(): Property[] {
  return sampleProperties.map((p) => ({ ...p, address: { ...p.address } }))
}

/** Test hook: change the delay and the scheduled live updates. */
export function configureFakeApi(opts: {
  delayMs?: number
  scheduledUpdates?: ScheduledUpdate[]
}) {
  if (opts.delayMs !== undefined) delayMs = opts.delayMs
  if (opts.scheduledUpdates !== undefined) schedule = opts.scheduledUpdates
}

/** Test hook: back to the initial data, an empty watchlist, no subscribers. */
export function resetFakeApi() {
  delayMs = DEFAULT_DELAY_MS
  schedule = DEFAULT_SCHEDULE
  store = cloneSample()
  watchlist = []
  nextUserId = 1
  subscribers.clear()
}

/** Test hook: deliver a live update to every subscriber now. */
export function pushFakeUpdate(update: PropertyUpdate) {
  emit(update)
}

function emit(update: PropertyUpdate) {
  applyToStore(update)
  for (const cb of [...subscribers]) cb(update)
}

function applyToStore(update: PropertyUpdate) {
  const i = store.findIndex((p) => p.id === update.id)
  if (i >= 0) {
    const next = { ...store[i] }
    if (update.price !== undefined) next.price = update.price
    if (update.discount_price !== undefined)
      next.discount_price = update.discount_price
    if (update.status !== undefined) next.status = update.status
    store[i] = next
  }
}

async function respond<T>(produce: () => T): Promise<T> {
  if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs))
  if (new URLSearchParams(window.location.search).get('simulate') === 'error') {
    throw new ApiError(
      'server_error',
      'Something went wrong. Please try again.',
    )
  }
  return produce()
}

function copy(p: Property): Property {
  return { ...p, address: { ...p.address } }
}

function matches(p: Property, f: Filters): boolean {
  const price = effectivePrice(p)
  return (
    (f.listing_type === undefined || p.listing_type === f.listing_type) &&
    (f.property_type === undefined || p.property_type === f.property_type) &&
    (f.min_rooms === undefined || p.rooms >= f.min_rooms) &&
    (f.min_price === undefined || price >= f.min_price) &&
    (f.max_price === undefined || price <= f.max_price)
  )
}

const comparators: Record<Sort, (a: Property, b: Property) => number> = {
  newest: (a, b) => b.listed_at.localeCompare(a.listed_at) || a.id - b.id,
  price_asc: (a, b) => effectivePrice(a) - effectivePrice(b) || a.id - b.id,
  price_desc: (a, b) => effectivePrice(b) - effectivePrice(a) || a.id - b.id,
}

export function listProperties(
  filters: Filters,
  sort: Sort,
  page: number,
): Promise<PageResult<Property>> {
  return respond(() => {
    const all = store.filter((p) => matches(p, filters)).sort(comparators[sort])
    const totalPages = Math.max(1, Math.ceil(all.length / PAGE_SIZE))
    const current = Math.min(Math.max(1, Math.floor(page) || 1), totalPages)
    const start = (current - 1) * PAGE_SIZE
    return {
      items: all.slice(start, start + PAGE_SIZE).map(copy),
      page: current,
      totalPages,
      totalCount: all.length,
    }
  })
}

export function getProperty(id: number): Promise<Property> {
  return respond(() => {
    const p = store.find((x) => x.id === id)
    if (!p) throw new ApiError('not_found', 'Property not found')
    return copy(p)
  })
}

export function getWatchlist(): Promise<Property[]> {
  return respond(() =>
    watchlist
      .map((id) => store.find((p) => p.id === id))
      .filter((p): p is Property => p !== undefined)
      .map(copy),
  )
}

export function addToWatchlist(id: number): Promise<void> {
  return respond(() => {
    if (!store.some((p) => p.id === id))
      throw new ApiError('not_found', 'Property not found')
    if (!watchlist.includes(id)) watchlist = [...watchlist, id]
  })
}

export function removeFromWatchlist(id: number): Promise<void> {
  return respond(() => {
    watchlist = watchlist.filter((x) => x !== id)
  })
}

export function login(email: string, password: string): Promise<User> {
  return respond(() => {
    if (password === 'wrong') {
      throw new ApiError('invalid_credentials', 'Invalid email or password')
    }
    return { id: nextUserId++, name: email.split('@')[0], email }
  })
}

export function register(
  name: string,
  email: string,
  password: string,
): Promise<User> {
  void password
  return respond(() => {
    if (email.trim().toLowerCase() === 'taken@example.com') {
      throw new ApiError('validation_failed', 'Validation failed', {
        email: ['has already been taken'],
      })
    }
    return { id: nextUserId++, name, email }
  })
}

/**
 * Live property updates. ActionCable plugs in here later; for now the fake
 * sends the scheduled updates a few seconds after each subscription.
 * Returns an unsubscribe function.
 */
export function subscribeToPropertyUpdates(
  cb: (u: PropertyUpdate) => void,
): () => void {
  subscribers.add(cb)
  const timers = schedule.map(({ afterMs, update }) =>
    setTimeout(() => {
      if (!subscribers.has(cb)) return
      const u = {
        ...update,
        changed_at: update.changed_at || new Date().toISOString(),
      }
      applyToStore(u)
      cb(u)
    }, afterMs),
  )
  return () => {
    subscribers.delete(cb)
    timers.forEach(clearTimeout)
  }
}
