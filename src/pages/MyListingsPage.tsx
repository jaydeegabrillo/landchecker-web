import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { getMyListings, type Property } from '../api'
import { useAuth } from '../auth/AuthContext'
import { ErrorMessage, Loading } from '../components/LoadState'
import PropertyArt from '../components/PropertyArt'
import PropertyCard from '../components/PropertyCard'
import { pillOutline, primaryButton } from '../components/styles'

const FROM = '/my-listings'

type Load =
  | { status: 'loading'; key: string }
  | { status: 'error'; key: string }
  | {
      status: 'ready'
      key: string
      items: Property[]
      page: number
      totalPages: number
      total: number
    }

function LogInPrompt() {
  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-line bg-linear-160 from-tint to-tint-2 px-6 py-12 text-center sm:py-14">
      <PropertyArt type="house" className="mx-auto mb-6 w-32" />
      <h2 className="text-xl font-semibold">Log in to see your listings</h2>
      <p className="mx-auto mt-2 mb-7 max-w-sm text-muted">
        The properties you list for sale or rent are kept with your account.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/login" state={{ from: FROM }} className={primaryButton}>
          Log in
        </Link>
        <Link to="/register" className={pillOutline}>
          Create an account
        </Link>
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-line bg-linear-160 from-tint to-tint-2 px-6 py-12 text-center sm:py-14">
      <PropertyArt type="house" className="mx-auto mb-6 w-32" />
      <p className="text-xl font-semibold">You haven't listed anything yet</p>
      <p className="mx-auto mt-2 mb-7 max-w-sm text-muted">
        List a property for sale or rent and it shows up here, whatever its
        status.
      </p>
      <Link to="/sell" className={primaryButton}>
        List a property
      </Link>
    </div>
  )
}

/** "My listings": the properties the logged-in person is the seller of. */
function MyListingsPage() {
  const { user, authed } = useAuth()
  const userId = user?.id
  const [attempt, setAttempt] = useState(0)
  const key = `${userId}#${attempt}`
  const [load, setLoad] = useState<Load>({ status: 'loading', key })
  const [more, setMore] = useState<'idle' | 'loading' | 'error'>('idle')

  // The latest authed, without refetching each time the session object is
  // refreshed (the account check on load replaces it).
  const authedRef = useRef(authed)
  useEffect(() => {
    authedRef.current = authed
  })

  useEffect(() => {
    if (userId === undefined) return
    let active = true
    authedRef
      .current((token) => getMyListings(token, userId, 1))
      .then(
        (result) =>
          active &&
          setLoad({
            status: 'ready',
            key,
            items: result.items,
            page: result.page,
            totalPages: result.totalPages,
            total: result.totalCount,
          }),
        () => active && setLoad({ status: 'error', key }),
      )
    return () => {
      active = false
    }
  }, [userId, key])

  const heading = (count?: number) => (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-3xl font-bold tracking-tight sm:text-[38px]">
        My listings
        {count !== undefined && count > 0 && (
          <span className="ml-3 text-lg font-medium text-muted">
            ({count} listed)
          </span>
        )}
      </h1>
      {userId !== undefined && (
        <Link to="/sell" className={pillOutline}>
          List a property
        </Link>
      )}
    </div>
  )

  if (userId === undefined)
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-8 sm:py-14">
        {heading()}
        <LogInPrompt />
      </div>
    )

  const current: Load = load.key === key ? load : { status: 'loading', key }

  async function showMore() {
    if (current.status !== 'ready' || userId === undefined) return
    setMore('loading')
    try {
      const next = await authedRef.current((token) =>
        getMyListings(token, userId, current.page + 1),
      )
      setLoad((l) => {
        if (l.status !== 'ready' || l.key !== key) return l
        const seen = new Set(l.items.map((p) => p.id))
        return {
          ...l,
          items: [...l.items, ...next.items.filter((p) => !seen.has(p.id))],
          page: next.page,
          totalPages: next.totalPages,
          total: next.totalCount,
        }
      })
      setMore('idle')
    } catch {
      setMore('error')
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-8 sm:py-14">
      {heading(current.status === 'ready' ? current.total : undefined)}
      {current.status === 'loading' ? (
        <Loading label="Loading your listings…" />
      ) : current.status === 'error' ? (
        <ErrorMessage
          message="We couldn't load your listings."
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : current.items.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-[26px] sm:grid-cols-2 lg:grid-cols-3">
            {current.items.map((p) => (
              <PropertyCard key={p.id} property={p} from={FROM} />
            ))}
          </div>
          {current.page < current.totalPages && (
            <div className="mt-10 text-center">
              {more === 'error' && (
                <p role="alert" className="mb-3 text-brand-text">
                  We couldn't load more listings.
                </p>
              )}
              <button
                type="button"
                onClick={() => void showMore()}
                disabled={more === 'loading'}
                className={pillOutline}
              >
                {more === 'loading' ? 'Loading…' : 'Show more'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

export default MyListingsPage
