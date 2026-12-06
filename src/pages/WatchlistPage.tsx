import { useEffect } from 'react'
import { Link } from 'react-router'
import { ErrorMessage, Loading } from '../components/LoadState'
import PropertyArt from '../components/PropertyArt'
import PropertyCard from '../components/PropertyCard'
import { pillOutline, primaryButton } from '../components/styles'
import { useWatchlist } from '../watchlist/WatchlistContext'

function LogInPrompt() {
  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-line bg-linear-160 from-tint to-tint-2 px-6 py-12 text-center sm:py-14">
      <PropertyArt type="house" className="mx-auto mb-6 w-32" />
      <h2 className="text-xl font-semibold">Log in to see your watchlist</h2>
      <p className="mx-auto mt-2 mb-7 max-w-sm text-muted">
        Your saved properties are kept with your account, so they are there on
        every device.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link
          to="/login"
          state={{ from: '/watchlist' }}
          className={primaryButton}
        >
          Log in
        </Link>
        <Link to="/register" className={pillOutline}>
          Create an account
        </Link>
      </div>
    </div>
  )
}

function WatchlistPage() {
  const { items, count, status, reload, loggedIn } = useWatchlist()

  // Fetch fresh on every visit, so the list (and any error) is current.
  useEffect(() => {
    void reload()
  }, [reload])

  if (!loggedIn)
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-8 sm:py-14">
        <h1 className="mb-8 text-3xl font-bold tracking-tight sm:text-[38px]">
          Watchlist
        </h1>
        <LogInPrompt />
      </div>
    )

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-8 sm:py-14">
      <h1 className="mb-8 text-3xl font-bold tracking-tight sm:text-[38px]">
        Watchlist
        {status === 'ready' && count > 0 && (
          <span className="ml-3 text-lg font-medium text-muted">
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
        <div className="mx-auto max-w-xl rounded-3xl border border-line bg-linear-160 from-tint to-tint-2 px-6 py-12 text-center sm:py-14">
          <PropertyArt type="house" className="mx-auto mb-6 w-32" />
          <p className="text-xl font-semibold">No saved properties yet</p>
          <p className="mx-auto mt-2 mb-7 max-w-sm text-muted">
            Tap the heart on any property to keep an eye on it here. Price and
            status changes show up live.
          </p>
          <Link to="/properties" className={primaryButton}>
            Browse properties
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-[26px] sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <PropertyCard key={p.id} property={p} from="/watchlist" />
          ))}
        </div>
      )}
    </div>
  )
}

export default WatchlistPage
