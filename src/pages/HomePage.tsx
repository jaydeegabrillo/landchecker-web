import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { listProperties, type Property, type PropertyType } from '../api'
import Hero from '../components/Hero'
import { ErrorMessage, Loading } from '../components/LoadState'
import PropertyArt from '../components/PropertyArt'
import PropertyCard from '../components/PropertyCard'
import { focusRing, pillOutline } from '../components/styles'

const typePlural: Record<PropertyType, string> = {
  house: 'Houses',
  apartment: 'Apartments',
  townhouse: 'Townhouses',
  unit: 'Units',
  land: 'Land',
}

const sectionTitle = 'text-2xl font-bold tracking-tight sm:text-[32px]'
const section = 'mx-auto w-full max-w-7xl px-4 py-14 sm:px-8 sm:py-16'

/** Listing counts per property type; null until they arrive (or if they fail). */
function useTypeCounts(): Record<PropertyType, number> | null {
  const [counts, setCounts] = useState<Record<PropertyType, number> | null>(
    null,
  )
  useEffect(() => {
    let active = true
    const types = Object.keys(typePlural) as PropertyType[]
    Promise.all(
      types.map((t) => listProperties({ property_type: t }, 'newest', 1)),
    ).then(
      (results) =>
        active &&
        setCounts(
          Object.fromEntries(
            types.map((t, i) => [t, results[i].totalCount]),
          ) as Record<PropertyType, number>,
        ),
      () => {},
    )
    return () => {
      active = false
    }
  }, [])
  return counts
}

function BrowseByType() {
  const counts = useTypeCounts()
  return (
    <section aria-labelledby="types-heading" className={section}>
      <h2 id="types-heading" className={`${sectionTitle} mb-7`}>
        Browse by property type
      </h2>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {(Object.keys(typePlural) as PropertyType[]).map((t) => (
          <li key={t}>
            <Link
              to={`/properties?property_type=${t}`}
              className={`flex h-full flex-col items-center gap-3 rounded-[20px] border border-line bg-white px-4 py-6 text-center transition hover:-translate-y-0.5 hover:border-brand hover:shadow-[0_16px_40px_rgba(255,94,56,0.14)] ${focusRing}`}
            >
              <PropertyArt type={t} className="w-20" />
              <span className="text-lg font-semibold text-ink">
                {typePlural[t]}
              </span>
              <span className="min-h-5 text-sm text-muted">
                {counts &&
                  `${counts[t]} ${counts[t] === 1 ? 'listing' : 'listings'}`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

type Latest =
  | { status: 'loading' }
  | { status: 'ready'; items: Property[] }
  | { status: 'error' }

function LatestListings() {
  const [attempt, setAttempt] = useState(0)
  const [latest, setLatest] = useState<Latest>({ status: 'loading' })
  useEffect(() => {
    let active = true
    listProperties({}, 'newest', 1).then(
      (r) =>
        active && setLatest({ status: 'ready', items: r.items.slice(0, 3) }),
      () => active && setLatest({ status: 'error' }),
    )
    return () => {
      active = false
    }
  }, [attempt])

  return (
    <div className="border-y border-line bg-tint/60">
      <section aria-labelledby="latest-heading" className={section}>
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <h2 id="latest-heading" className={sectionTitle}>
            Latest listings
          </h2>
          <Link to="/properties" className={pillOutline}>
            View all properties
          </Link>
        </div>
        {latest.status === 'loading' ? (
          <Loading label="Loading properties…" />
        ) : latest.status === 'error' ? (
          <ErrorMessage
            message="We couldn't load the latest listings."
            onRetry={() => {
              setLatest({ status: 'loading' })
              setAttempt((n) => n + 1)
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latest.items.map((p) => (
              <PropertyCard key={p.id} property={p} from="/" headingLevel={3} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

const steps = [
  {
    title: 'Search and filter',
    text: 'Narrow listings by sale or rent, property type, bedrooms and price.',
  },
  {
    title: 'Save to your watchlist',
    text: 'Tap the heart on any property to keep it in one place.',
  },
  {
    title: 'See changes live',
    text: 'Price drops and status changes show up as they happen.',
  },
]

function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className={section}>
      <h2 id="how-heading" className={`${sectionTitle} mb-8`}>
        How it works
      </h2>
      <ol className="grid gap-6 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-4">
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-tint-2 font-bold text-brand-text"
            >
              {i + 1}
            </span>
            <div>
              <h3 className="text-lg font-semibold">{s.title}</h3>
              <p className="mt-1 text-muted">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

function HomePage() {
  const { search } = useLocation()
  // Filtered addresses used to live on the home page; keep old links working.
  if (search)
    return <Navigate to={{ pathname: '/properties', search }} replace />
  return (
    <>
      <Hero />
      <BrowseByType />
      <LatestListings />
      <HowItWorks />
    </>
  )
}

export default HomePage
