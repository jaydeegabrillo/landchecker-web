import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import {
  ApiError,
  getProperty,
  type Property,
  type PropertyUpdate,
} from '../api'
import { ListingTypeBadge, LiveBadge, StatusBadge } from '../components/Badges'
import { ErrorMessage, Loading } from '../components/LoadState'
import PriceTag from '../components/PriceTag'
import { linkClass } from '../components/styles'
import WatchlistToggle from '../components/WatchlistToggle'
import { listingTypeLabel, propertyTypeLabel, statusLabel } from '../lib/labels'
import {
  applyUpdate,
  describeUpdate,
  useLiveUpdates,
} from '../live/useLiveUpdates'
import NotFoundPage from './NotFoundPage'

type Load =
  | { status: 'loading'; key: string }
  | { status: 'ready'; key: string; property: Property }
  | { status: 'not_found'; key: string }
  | { status: 'error'; key: string }

function backTarget(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from
  return typeof from === 'string' && from.startsWith('/') ? from : '/'
}

function PropertyDetailPage() {
  const { id: rawId } = useParams()
  const location = useLocation()
  const id = rawId !== undefined && /^\d+$/.test(rawId) ? Number(rawId) : null
  const [attempt, setAttempt] = useState(0)
  const key = `${id}#${attempt}`
  const [load, setLoad] = useState<Load>({ status: 'loading', key })
  const updates = useLiveUpdates()

  useEffect(() => {
    if (id === null) return
    let active = true
    getProperty(id).then(
      (property) => active && setLoad({ status: 'ready', key, property }),
      (err: unknown) => {
        if (!active) return
        const notFound = err instanceof ApiError && err.code === 'not_found'
        setLoad({ status: notFound ? 'not_found' : 'error', key })
      },
    )
    return () => {
      active = false
    }
  }, [id, key])

  if (id === null) return <NotFoundPage />
  const current: Load = load.key === key ? load : { status: 'loading', key }
  if (current.status === 'not_found') return <NotFoundPage />

  const back = (
    <Link to={backTarget(location.state)} className={linkClass}>
      Back to results
    </Link>
  )

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">
      <p className="mb-6 text-sm">{back}</p>
      {current.status === 'loading' ? (
        <Loading label="Loading property…" />
      ) : current.status === 'error' ? (
        <ErrorMessage
          message="We couldn't load this property."
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : (
        <Details
          shown={applyUpdate(current.property, updates.get(id))}
          change={describeLive(current.property, updates.get(id))}
        />
      )}
    </div>
  )
}

function describeLive(p: Property, u: PropertyUpdate | undefined) {
  return u ? describeUpdate(p, u) : null
}

function Details({
  shown: p,
  change,
}: {
  shown: Property
  change: string | null
}) {
  const facts: [string, string][] = [
    ['Rooms', String(p.rooms)],
    ['Property type', propertyTypeLabel[p.property_type]],
    ['Listing type', listingTypeLabel[p.listing_type]],
    ['Status', statusLabel[p.status]],
  ]
  return (
    <article className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <ListingTypeBadge type={p.listing_type} />
          <StatusBadge status={p.status} />
          {change && <LiveBadge text={change} />}
        </div>
        <h1 className="text-3xl leading-tight font-bold">{p.title}</h1>
        <p className="mt-2 text-gray-700">
          {p.address.street}, {p.address.suburb} {p.address.state}{' '}
          {p.address.postcode}
        </p>
        <h2 className="mt-8 mb-2 text-lg font-semibold">About this property</h2>
        <p className="leading-relaxed">{p.description}</p>
      </div>
      <aside className="h-fit space-y-5 rounded-xl bg-white p-6 shadow-sm ring-1 ring-black/5">
        <PriceTag property={p} size="lg" />
        <ul aria-label="Property facts" className="divide-y divide-gray-200">
          {facts.map(([label, value]) => (
            <li key={label} className="flex justify-between py-2 text-sm">
              <span className="text-gray-700">{label}</span>
              <span className="font-semibold">{value}</span>
            </li>
          ))}
        </ul>
        <WatchlistToggle property={p} variant="button" />
      </aside>
    </article>
  )
}

export default PropertyDetailPage
