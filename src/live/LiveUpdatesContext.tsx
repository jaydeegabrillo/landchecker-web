import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import type { Property, PropertyUpdate } from '../api'
import { connectCable } from '../auth/cable'
import { applyUpdate, describeUpdate } from './useLiveUpdates'

/**
 * The live changes, kept outside React state. Each property's card subscribes
 * to its own entry, so a change re-renders that card and no other.
 */
class LiveStore {
  private updates = new Map<number, PropertyUpdate>()
  private baselines = new Map<number, Property>()
  private listeners = new Set<() => void>()

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  get(id: number): PropertyUpdate | undefined {
    return this.updates.get(id)
  }

  apply(u: PropertyUpdate) {
    // A new object for the changed property only; the rest keep theirs.
    this.updates.set(u.id, { ...this.updates.get(u.id), ...u })
    for (const listener of this.listeners) listener()
  }

  /** The property as the user first saw it, to describe what changed since. */
  baselineFor(p: Property): Property {
    const seen = this.baselines.get(p.id)
    if (seen) return seen
    this.baselines.set(p.id, p)
    return p
  }
}

const LiveUpdatesContext = createContext<LiveStore | null>(null)

/**
 * One live-update subscription for the whole session: the API's public
 * PropertyUpdatesChannel, on its own anonymous socket so it works logged out
 * too. Remembers each property as the user first saw it, so a change badge
 * stays visible on every page and after reloads, not just until the next
 * fetch returns the already-changed data.
 */
export function LiveUpdatesProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => new LiveStore())

  useEffect(
    () =>
      connectCable({
        channels: {
          PropertyUpdatesChannel: (m) => {
            if (typeof (m as PropertyUpdate)?.id !== 'number') return
            store.apply(m as PropertyUpdate)
          },
        },
      }),
    [store],
  )

  return (
    <LiveUpdatesContext.Provider value={store}>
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
  const store = useContext(LiveUpdatesContext)
  if (!store) throw new Error('useLiveProperty needs a LiveUpdatesProvider')
  const u = useSyncExternalStore(store.subscribe, () => store.get(p.id))
  const baseline = store.baselineFor(p)
  return useMemo(
    () => ({
      shown: applyUpdate(p, u),
      change: u ? describeUpdate(baseline, u) : null,
    }),
    [p, u, baseline],
  )
}
