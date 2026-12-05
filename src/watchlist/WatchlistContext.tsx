import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  addToWatchlist,
  getWatchlist,
  removeFromWatchlist,
  type Property,
} from '../api'

type Status = 'loading' | 'ready' | 'error'

interface WatchlistValue {
  items: Property[]
  count: number
  status: Status
  isSaved(id: number): boolean
  toggle(property: Property): Promise<void>
  reload(): Promise<void>
}

const WatchlistContext = createContext<WatchlistValue | null>(null)

export function WatchlistProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Property[]>([])
  const [status, setStatus] = useState<Status>('loading')

  const reload = useCallback(async () => {
    setStatus('loading')
    try {
      setItems(await getWatchlist())
      setStatus('ready')
    } catch {
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    let active = true
    getWatchlist().then(
      (list) => {
        if (!active) return
        setItems(list)
        setStatus('ready')
      },
      () => {
        if (active) setStatus('error')
      },
    )
    return () => {
      active = false
    }
  }, [])

  const isSaved = useCallback(
    (id: number) => items.some((p) => p.id === id),
    [items],
  )

  const toggle = useCallback(
    async (property: Property) => {
      // A failed call leaves the watchlist as it was.
      try {
        if (items.some((p) => p.id === property.id)) {
          await removeFromWatchlist(property.id)
          setItems((list) => list.filter((p) => p.id !== property.id))
        } else {
          await addToWatchlist(property.id)
          setItems((list) =>
            list.some((p) => p.id === property.id) ? list : [...list, property],
          )
        }
      } catch {
        // Nothing to do: the state is unchanged.
      }
    },
    [items],
  )

  const value = useMemo(
    () => ({ items, count: items.length, status, isSaved, toggle, reload }),
    [items, status, isSaved, toggle, reload],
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
