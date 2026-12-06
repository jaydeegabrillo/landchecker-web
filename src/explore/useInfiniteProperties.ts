import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { listProperties, type PageResult, type Property } from '../api'
import { parseExploreParams } from './searchParams'

export interface Results {
  items: Property[]
  /** The last page loaded. */
  page: number
  totalPages: number
  totalCount: number
}

type More = 'idle' | 'loading' | 'error'

type State =
  | { status: 'loading'; key: string }
  | { status: 'error'; key: string }
  | {
      status: 'ready'
      key: string
      results: Results
      /** When the first page came from the API. */
      fetchedAt: number
      /** Loading the next page: not started, running, or failed. */
      more: More
    }

export type InfiniteState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; results: Results; more: More }

/**
 * Searches already run, with every page loaded so far, so going back to a
 * filter combination shows it at once without asking the API. Live updates
 * patch the cards on top of these (see LiveUpdatesContext). Kept in memory
 * only, for a few minutes, so new listings still turn up.
 */
const FRESH_FOR_MS = 5 * 60_000
const MAX_REMEMBERED = 20
const remembered = new Map<string, { results: Results; fetchedAt: number }>()

function remember(search: string, results: Results, fetchedAt: number) {
  remembered.delete(search) // re-insert as the most recently used
  remembered.set(search, { results, fetchedAt })
  if (remembered.size > MAX_REMEMBERED)
    remembered.delete(remembered.keys().next().value!)
}

/** A remembered search, if still fresh (or at any age, with anyAge). */
function recall(search: string, anyAge = false) {
  const hit = remembered.get(search)
  if (!hit) return undefined
  if (!anyAge && Date.now() - hit.fetchedAt > FRESH_FOR_MS) return undefined
  return hit
}

/**
 * Where the listings page was left, so coming back to it (the Back button, or
 * "Back to results") shows the same results at the same place instead of
 * starting again from the first page.
 */
let saved: { search: string; scrollY: number } | null = null

function append(results: Results, next: PageResult<Property>): Results {
  // A listing can move between pages while scrolling; never show it twice.
  const seen = new Set(results.items.map((p) => p.id))
  return {
    items: [...results.items, ...next.items.filter((p) => !seen.has(p.id))],
    page: next.page,
    totalPages: next.totalPages,
    totalCount: next.totalCount,
  }
}

function firstResults(r: PageResult<Property>): Results {
  return {
    items: r.items,
    page: r.page,
    totalPages: r.totalPages,
    totalCount: r.totalCount,
  }
}

/** Ready from memory, or loading. */
function startState(key: string, hit: ReturnType<typeof recall>): State {
  return hit
    ? { status: 'ready', key, ...hit, more: 'idle' }
    : { status: 'loading', key }
}

/**
 * The listings for a search (the query string), a page at a time: the first
 * page loads when the search changes, and loadMore adds the next one. A
 * search run in the last few minutes comes back from memory instead.
 * With `restore`, also goes back to the scroll position saved when the page
 * was last left, if it was for the same search.
 */
export function useInfiniteProperties(
  search: string,
  { enabled, restore }: { enabled: boolean; restore: boolean },
) {
  const [attempt, setAttempt] = useState(0)
  const key = `${search}#${attempt}`
  const [restored] = useState(() =>
    restore && saved?.search === search && recall(search, true) ? saved : null,
  )
  const [state, setState] = useState<State>(() =>
    startState(key, recall(search, restored !== null)),
  )

  // A new search or attempt: start from memory when it can.
  if (state.key !== key) setState(startState(key, recall(search)))

  const current: State = state.key === key ? state : { status: 'loading', key }
  const needsFirstPage = enabled && current.status === 'loading'

  useEffect(() => {
    if (!needsFirstPage) return
    let active = true
    const { filters, sort } = parseExploreParams(new URLSearchParams(search))
    listProperties(filters, sort, 1).then(
      (r) =>
        active &&
        setState({
          status: 'ready',
          key,
          results: firstResults(r),
          fetchedAt: Date.now(),
          more: 'idle',
        }),
      () => active && setState({ status: 'error', key }),
    )
    return () => {
      active = false
    }
  }, [needsFirstPage, search, key])

  const hasMore =
    current.status === 'ready' &&
    current.results.page < current.results.totalPages
  const nextPage = current.status === 'ready' ? current.results.page + 1 : 0
  const moreLoading = current.status === 'ready' && current.more === 'loading'

  const loadMore = useCallback(() => {
    if (!hasMore || moreLoading) return
    // Only apply the reply to the search it was asked for.
    const update = (change: (s: State & { status: 'ready' }) => State) =>
      setState((s) => (s.key === key && s.status === 'ready' ? change(s) : s))
    update((s) => ({ ...s, more: 'loading' }))
    const { filters, sort } = parseExploreParams(new URLSearchParams(search))
    listProperties(filters, sort, nextPage).then(
      (r) =>
        update((s) => ({ ...s, more: 'idle', results: append(s.results, r) })),
      () => update((s) => ({ ...s, more: 'error' })),
    )
  }, [hasMore, moreLoading, key, search, nextPage])

  // Remember what is on screen, and where the page was when it is left.
  const shown = current.status === 'ready' ? current : null
  useEffect(() => {
    if (shown) remember(search, shown.results, shown.fetchedAt)
  }, [search, shown])
  const latestSearch = useRef(search)
  useEffect(() => {
    latestSearch.current = search
  })
  useEffect(
    () => () => {
      saved = { search: latestSearch.current, scrollY: window.scrollY }
    },
    [],
  )

  // Back where the reader was, before the browser paints.
  useLayoutEffect(() => {
    if (restored) window.scrollTo(0, restored.scrollY)
  }, [restored])

  const view: InfiniteState =
    current.status === 'ready'
      ? { status: 'ready', results: current.results, more: current.more }
      : { status: current.status }

  return {
    state: view,
    hasMore,
    loadMore,
    retry: () => setAttempt((n) => n + 1),
  }
}

/** Forgets remembered searches and the saved place, as a full page reload does. */
export function forgetSavedResults() {
  saved = null
  remembered.clear()
}
