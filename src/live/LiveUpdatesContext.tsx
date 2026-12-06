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
import type { Property, PropertyUpdate } from '../api'
import { connectCable } from '../auth/cable'
import { applyUpdate, describeUpdate } from './useLiveUpdates'

interface LiveValue {
  updates: Map<number, PropertyUpdate>
  baselineFor(p: Property): Property
}

const LiveUpdatesContext = createContext<LiveValue | null>(null)

/**
 * One live-update subscription for the whole session: the API's public
 * PropertyUpdatesChannel, on its own anonymous socket so it works logged out
 * too. Remembers each property as the user first saw it, so a change badge
 * stays visible on every page and after reloads, not just until the next
 * fetch returns the already-changed data.
 */
export function LiveUpdatesProvider({ children }: { children: ReactNode }) {
  const [updates, setUpdates] = useState(
    () => new Map<number, PropertyUpdate>(),
  )
  const baselines = useRef(new Map<number, Property>())

  useEffect(
    () =>
      connectCable({
        channels: {
          PropertyUpdatesChannel: (m) => {
            if (typeof (m as PropertyUpdate)?.id !== 'number') return
            const u = m as PropertyUpdate
            setUpdates((prev) => {
              const next = new Map(prev)
              next.set(u.id, { ...prev.get(u.id), ...u })
              return next
            })
          },
        },
      }),
    [],
  )

  const baselineFor = useCallback((p: Property) => {
    const seen = baselines.current.get(p.id)
    if (seen) return seen
    baselines.current.set(p.id, p)
    return p
  }, [])

  const value = useMemo(
    () => ({ updates, baselineFor }),
    [updates, baselineFor],
  )
  return (
    <LiveUpdatesContext.Provider value={value}>
      {children}
    </LiveUpdatesContext.Provider>
  )
}

/** The property with live changes applied, and its badge text (or null). */
// eslint-disable-next-line react-refresh/only-export-components
export function useLiveProperty(p: Property): {
  shown: Property
  change: string | null
} {
  const value = useContext(LiveUpdatesContext)
  if (!value) throw new Error('useLiveProperty needs a LiveUpdatesProvider')
  const baseline = value.baselineFor(p)
  const u = value.updates.get(p.id)
  return {
    shown: applyUpdate(p, u),
    change: u ? describeUpdate(baseline, u) : null,
  }
}
