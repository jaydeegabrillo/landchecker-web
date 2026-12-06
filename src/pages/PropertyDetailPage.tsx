import { useEffect, useId, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { ApiError, getProperty, type Property } from '../api'
import { useAuth } from '../auth/AuthContext'
import { ListingTypeBadge, LiveBadge } from '../components/Badges'
import { ErrorMessage, Loading } from '../components/LoadState'
import PriceTag from '../components/PriceTag'
import PropertyPhoto from '../components/PropertyPhoto'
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

function photoAlt(p: Property, index: number): string {
  return p.images[index]?.alt_text || `${p.title}, photo ${index + 1}`
}

function backLabel(target: string): string {
  if (target === '/') return 'Back to home'
  if (target === '/watchlist') return 'Back to watchlist'
  if (target === '/my-listings') return 'Back to my listings'
  return 'Back to results'
}

/** Who to get in touch with: the name, and email and phone as links. */
function ContactCard({ property: p }: { property: Property }) {
  const headingId = useId()
  const linkClass = `rounded-sm font-medium break-all text-brand-text hover:underline ${focusRing}`
  return (
    <section
      aria-labelledby={headingId}
      className="space-y-2 border-t border-line pt-5"
    >
      <h2 id={headingId} className="text-base font-semibold">
        Contact the seller
      </h2>
      <p className="text-[15px]">{p.contact_name}</p>
      <ul className="space-y-1.5 text-[15px]">
        {p.contact_email && (
          <li>
            <a href={`mailto:${p.contact_email}`} className={linkClass}>
              {p.contact_email}
            </a>
          </li>
        )}
        {p.contact_phone && (
          <li>
            <a
              href={`tel:${p.contact_phone.replace(/[^\d+]/g, '')}`}
              className={linkClass}
            >
              {p.contact_phone}
            </a>
          </li>
        )}
      </ul>
    </section>
  )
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
      // The listings page uses this to show the results as they were left.
      state={{ restoreResults: true }}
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
  const { user } = useAuth()
  const isMine = user !== null && p.seller_id === user.id
  const [photoIndex, setPhotoIndex] = useState(0)
  const photo = p.images[photoIndex]
  const facts: [string, string][] = [
    ['Bedrooms', String(p.rooms)],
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
        <PropertyPhoto
          property={p}
          image={photo}
          alt={photo ? photoAlt(p, photoIndex) : ''}
          artClassName="w-[46%] max-w-[360px] sm:w-[28%]"
        />
        <div className="absolute top-4 left-4 flex flex-wrap gap-1.5 sm:top-5 sm:left-5">
          <ListingTypeBadge type={p.listing_type} />
          {change && <LiveBadge text={change} />}
        </div>
      </div>
      {p.images.length > 1 && (
        <ul
          aria-label="Photos"
          className="mt-3 flex gap-2 overflow-x-auto pb-1"
        >
          {p.images.map((image, i) => (
            <li key={image.id} className="shrink-0">
              <button
                type="button"
                aria-label={`Show photo ${i + 1} of ${p.images.length}`}
                aria-pressed={i === photoIndex}
                onClick={() => setPhotoIndex(i)}
                className={`relative block h-16 w-24 cursor-pointer overflow-hidden rounded-xl border-2 sm:h-20 sm:w-28 ${
                  i === photoIndex ? 'border-brand' : 'border-transparent'
                } ${focusRing}`}
              >
                <img
                  src={image.url}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-8 grid gap-8 sm:mt-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
        <div>
          <h1 className="text-3xl leading-tight font-bold tracking-tight sm:text-[40px]">
            {p.title}
          </h1>
          <p className="mt-3 text-lg text-muted">
            {p.address}, {p.suburb_or_city}
          </p>
          <p className="mt-2 text-[15px]">
            <a
              href={p.map_url}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-1.5 rounded-sm font-medium text-brand-text hover:underline ${focusRing}`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" />
                <circle cx="12" cy="9.5" r="2.5" />
              </svg>
              View on map
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          </p>
          {p.description && (
            <>
              <h2 className="mt-10 mb-3 text-xl font-semibold">
                About this property
              </h2>
              <p className="max-w-prose text-[17px] leading-relaxed">
                {p.description}
              </p>
            </>
          )}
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
          {isMine && (
            <p className="rounded-xl bg-tint px-4 py-3 text-[15px]">
              This is your listing.{' '}
              <Link
                to="/my-listings"
                className={`rounded-sm font-medium text-brand-text underline underline-offset-4 ${focusRing}`}
              >
                See all your listings
              </Link>
            </p>
          )}
          <ContactCard property={p} />
        </aside>
      </div>
    </article>
  )
}

export default PropertyDetailPage
