import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { ApiError, getProperty, type Property } from '../api'
import { ListingTypeBadge, LiveBadge } from '../components/Badges'
import { ErrorMessage, Loading } from '../components/LoadState'
import PriceTag from '../components/PriceTag'
import PropertyArt from '../components/PropertyArt'
import { cardClass, focusRing } from '../components/styles'
import WatchlistToggle from '../components/WatchlistToggle'
import { listingTypeLabel, propertyTypeLabel, statusLabel } from '../lib/labels'
import { useLiveProperty } from '../live/LiveUpdatesContext'
import NotFoundPage from './NotFoundPage'

type Load =
  | { status: 'loading'; key: string }
  | { status: 'ready'; key: string; property: Property }
  | { status: 'not_found'; key: string }
  | { status: 'error'; key: string }

function backTarget(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from
  return typeof from === 'string' && from.startsWith('/') ? from : '/properties'
}

function backLabel(target: string): string {
  if (target === '/') return 'Back to home'
  if (target === '/watchlist') return 'Back to watchlist'
  return 'Back to results'
}

function PropertyDetailPage() {
  const { id: rawId } = useParams()
  const location = useLocation()
  const id = rawId !== undefined && /^\d+$/.test(rawId) ? Number(rawId) : null
  const [attempt, setAttempt] = useState(0)
  const key = `${id}#${attempt}`
  const [load, setLoad] = useState<Load>({ status: 'loading', key })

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

  const backTo = backTarget(location.state)
  const back = (
    <Link
      to={backTo}
      className={`inline-flex items-center gap-1.5 rounded-sm font-medium text-brand-text hover:underline ${focusRing}`}
    >
      <span aria-hidden="true">‹</span> {backLabel(backTo)}
    </Link>
  )

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-8 sm:py-10">
      <p className="mb-6 text-[15px]">{back}</p>
      {current.status === 'loading' ? (
        <Loading label="Loading property…" />
      ) : current.status === 'error' ? (
        <ErrorMessage
          message="We couldn't load this property."
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : (
        <Details property={current.property} />
      )}
    </div>
  )
}

function Details({ property }: { property: Property }) {
  const { shown: p, change } = useLiveProperty(property)
  const facts: [string, string][] = [
    ['Rooms', String(p.rooms)],
    ['Property type', propertyTypeLabel[p.property_type]],
    ['Listing type', listingTypeLabel[p.listing_type]],
    ['Status', statusLabel[p.status]],
  ]
  return (
    <article>
      <div
        data-testid="property-art"
        className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-3xl bg-linear-160 from-tint to-tint-2 sm:aspect-[16/7]"
      >
        <PropertyArt
          type={p.property_type}
          className="w-[46%] max-w-[360px] sm:w-[28%]"
        />
        <div className="absolute top-4 left-4 flex flex-wrap gap-1.5 sm:top-5 sm:left-5">
          <ListingTypeBadge type={p.listing_type} />
          {change && <LiveBadge text={change} />}
        </div>
      </div>
      <div className="mt-8 grid gap-8 sm:mt-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
        <div>
          <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-[40px]">
            {p.title}
          </h1>
          <p className="mt-3 text-lg text-muted">
            {p.address.street}, {p.address.suburb} {p.address.state}{' '}
            {p.address.postcode}
          </p>
          <h2 className="mt-10 mb-3 text-xl font-semibold">
            About this property
          </h2>
          <p className="max-w-prose text-[17px] leading-relaxed">
            {p.description}
          </p>
        </div>
        <aside className={`${cardClass} h-fit space-y-6 p-6 sm:p-7`}>
          <PriceTag property={p} size="lg" />
          <ul aria-label="Property facts" className="divide-y divide-line">
            {facts.map(([label, value]) => (
              <li
                key={label}
                className="flex justify-between py-2.5 text-[15px]"
              >
                <span className="text-muted">{label}</span>
                <span className="font-semibold">{value}</span>
              </li>
            ))}
          </ul>
          <div className="[&>button]:w-full">
            <WatchlistToggle property={p} variant="button" />
          </div>
        </aside>
      </div>
    </article>
  )
}

export default PropertyDetailPage
