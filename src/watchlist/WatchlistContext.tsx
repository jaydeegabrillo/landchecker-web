import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  ApiError,
  addToWatchlist,
  getWatchlist,
  removeFromWatchlist,
  type Property,
  type WatchlistItem,
} from '../api'
import { useAuth } from '../auth/AuthContext'

type Status = 'loading' | 'ready' | 'error'

interface WatchlistValue {
  /** Saved properties, most recently saved first. Empty when logged out. */
  items: Property[]
  count: number
  status: Status
  /** Saving needs an account. */
  loggedIn: boolean
  isSaved(id: number): boolean
  toggle(property: Property): Promise<void>
  reload(): Promise<void>
}

/** What is loaded, and for which token, so a new login never shows old data. */
interface State {
  token: string | null
  status: Status
  entries: WatchlistItem[]
}

type UserMessage =
  | { type: 'watchlist_item_added'; watchlist_item: WatchlistItem }
  | { type: 'watchlist_item_removed'; id: number }

const WatchlistContext = createContext<WatchlistValue | null>(null)

/**
 * The logged-in person's watchlist from the API. Changes made in their other
 * tabs and devices arrive on UserChannel and are applied here.
 */
export function WatchlistProvider({ children }: { children: ReactNode }) {
  const { token, authed, onUserMessage } = useAuth()
  const [state, setState] = useState<State>({
    token: null,
    status: 'ready',
    entries: [],
  })
  // The latest authed, without reloading the list whenever the session
  // object changes (a new name, say).
  const authedRef = useRef(authed)
  useEffect(() => {
    authedRef.current = authed
  })

  const fetchList = useCallback((forToken: string) => {
    let active = true
    authedRef.current(getWatchlist).then(
      (entries) =>
        active && setState({ token: forToken, status: 'ready', entries }),
      () =>
        active && setState({ token: forToken, status: 'error', entries: [] }),
    )
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (token) return fetchList(token)
  }, [token, fetchList])

  // Until the list for this token arrives, show it as loading.
  const current: State = !token
    ? { token: null, status: 'ready', entries: [] }
    : state.token === token
      ? state
      : { token, status: 'loading', entries: [] }

  const reload = useCallback(async () => {
    if (!token) return
    setState({ token, status: 'loading', entries: [] })
    try {
      const entries = await authedRef.current(getWatchlist)
      setState({ token, status: 'ready', entries })
    } catch {
      setState({ token, status: 'error', entries: [] })
    }
  }, [token])

  const add = useCallback(
    (item: WatchlistItem) =>
      setState((s) =>
        s.entries.some(
          (e) => e.id === item.id || e.property.id === item.property.id,
        )
          ? s
          : { ...s, entries: [item, ...s.entries] },
      ),
    [],
  )
  const remove = useCallback(
    (itemId: number) =>
      setState((s) => ({
        ...s,
        entries: s.entries.filter((e) => e.id !== itemId),
      })),
    [],
  )

  useEffect(
    () =>
      onUserMessage((raw) => {
        const m = raw as UserMessage
        if (m?.type === 'watchlist_item_added') add(m.watchlist_item)
        else if (m?.type === 'watchlist_item_removed') remove(m.id)
      }),
    [onUserMessage, add, remove],
  )

  const entries = current.entries
  const isSaved = useCallback(
    (id: number) => entries.some((e) => e.property.id === id),
    [entries],
  )

  const toggle = useCallback(
    async (property: Property) => {
      const saved = entries.find((e) => e.property.id === property.id)
      // A failed call leaves the watchlist as it was.
      try {
        if (saved) {
          await authed((t) => removeFromWatchlist(t, saved.id))
          remove(saved.id)
        } else {
          add(await authed((t) => addToWatchlist(t, property.id)))
        }
      } catch (err) {
        if (!(err instanceof ApiError)) return
        // Already removed, or already saved, elsewhere: match the server.
        if (saved && err.code === 'not_found') remove(saved.id)
        else if (!saved && err.code === 'validation_failed') void reload()
      }
    },
    [entries, authed, add, remove, reload],
  )

  const value = useMemo(
    () => ({
      items: entries.map((e) => e.property),
      count: entries.length,
      status: current.status,
      loggedIn: token !== null,
      isSaved,
      toggle,
      reload,
    }),
    [entries, current.status, token, isSaved, toggle, reload],
  )

  return (
    <WatchlistContext.Provider value={value}>
      {children}
    </WatchlistContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWatchlist(): WatchlistValue {
  const value = useContext(WatchlistContext)
  if (!value) throw new Error('useWatchlist needs a WatchlistProvider')
  return value
}
