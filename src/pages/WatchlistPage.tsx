import { useEffect } from 'react'
import { Link } from 'react-router'
import { ErrorMessage, Loading } from '../components/LoadState'
import PropertyCard from '../components/PropertyCard'
import { primaryButton } from '../components/styles'
import { useLiveUpdates } from '../live/useLiveUpdates'
import { useWatchlist } from '../watchlist/WatchlistContext'

function WatchlistPage() {
  const { items, count, status, reload } = useWatchlist()
  const updates = useLiveUpdates()

  // Fetch fresh on every visit, so the list (and any error) is current.
  useEffect(() => {
    void reload()
  }, [reload])

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">
      <h1 className="mb-6 text-3xl font-bold">
        Watchlist
        {status === 'ready' && count > 0 && (
          <span className="ml-2 text-lg font-medium text-gray-700">
            ({count} saved)
          </span>
        )}
      </h1>
      {status === 'loading' ? (
        <Loading label="Loading your watchlist…" />
      ) : status === 'error' ? (
        <ErrorMessage
          message="We couldn't load your watchlist."
          onRetry={() => void reload()}
        />
      ) : count === 0 ? (
        <div className="rounded-xl bg-white px-6 py-12 text-center shadow-sm ring-1 ring-black/5">
          <p className="text-lg font-semibold">No saved properties yet</p>
          <p className="mt-2 mb-6 text-gray-700">
            Tap the heart on any property to keep an eye on it here. Price and
            status changes show up live.
          </p>
          <Link to="/" className={primaryButton}>
            Browse properties
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <PropertyCard
              key={p.id}
              property={p}
              update={updates.get(p.id)}
              from="/watchlist"
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default WatchlistPage
