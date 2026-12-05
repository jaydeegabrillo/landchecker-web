import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import {
  PAGE_SIZE,
  listProperties,
  type Filters,
  type PageResult,
  type Property,
  type Sort,
} from '../api'
import FilterBar from '../components/FilterBar'
import Hero from '../components/Hero'
import { ErrorMessage, Loading } from '../components/LoadState'
import Pagination from '../components/Pagination'
import PropertyCard from '../components/PropertyCard'
import { pillOutline, pillSolid } from '../components/styles'
import { buildExploreSearch, parseExploreParams } from '../explore/searchParams'

type Load =
  | { status: 'loading'; key: string }
  | { status: 'ready'; key: string; result: PageResult<Property> }
  | { status: 'error'; key: string }

/** "Showing 1–9 of 30" for the page of results on screen. */
function countText(result: PageResult<Property>) {
  const first = (result.page - 1) * PAGE_SIZE + 1
  const last = first + result.items.length - 1
  return `Showing ${first}–${last} of ${result.totalCount}`
}

/** The section heading: featured, one listing type, or a search. */
function sectionHeading(filters: Filters): string {
  const keys = Object.keys(filters)
  if (keys.length === 0) return 'Featured properties'
  if (keys.length === 1 && filters.listing_type === 'sale')
    return 'Properties for sale'
  if (keys.length === 1 && filters.listing_type === 'rent')
    return 'Properties for rent'
  return 'Search results'
}

function ExplorePage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { filters, sort, page } = parseExploreParams(params)
  const search = buildExploreSearch(filters, sort, page)
  const invalidRange =
    filters.min_price !== undefined &&
    filters.max_price !== undefined &&
    filters.min_price > filters.max_price

  const [attempt, setAttempt] = useState(0)
  const loadKey = `${search}#${attempt}`
  const [load, setLoad] = useState<Load>({ status: 'loading', key: loadKey })

  useEffect(() => {
    if (invalidRange) return
    let active = true
    const {
      filters: f,
      sort: s,
      page: p,
    } = parseExploreParams(new URLSearchParams(search))
    listProperties(f, s, p).then(
      (result) => active && setLoad({ status: 'ready', key: loadKey, result }),
      () => active && setLoad({ status: 'error', key: loadKey }),
    )
    return () => {
      active = false
    }
  }, [search, loadKey, invalidRange])

  // A load for an older URL or attempt is shown as loading.
  const current: Load =
    load.key === loadKey ? load : { status: 'loading', key: loadKey }

  function go(nextFilters: Filters, nextSort: Sort, nextPage = 1) {
    navigate({
      pathname: '/',
      search: buildExploreSearch(nextFilters, nextSort, nextPage),
    })
  }

  function clear() {
    navigate('/')
  }

  const filtered = Object.keys(filters).length > 0 || sort !== 'newest'

  return (
    <>
      <Hero />
      <div className="relative mx-auto -mt-8 w-full max-w-7xl px-4 sm:px-8">
        <FilterBar
          filters={filters}
          sort={sort}
          onChange={(f, s) => go(f, s)}
        />
      </div>

      <section
        aria-labelledby="results-heading"
        className="mx-auto w-full max-w-7xl px-4 pt-14 pb-20 sm:px-8 sm:pt-16"
      >
        <div className="mb-7 flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2
              id="results-heading"
              className="text-3xl font-bold tracking-tight sm:text-[38px]"
            >
              {sectionHeading(filters)}
            </h2>
            <p className="mt-2 min-h-7 text-[17px] text-muted">
              {!invalidRange &&
                current.status === 'ready' &&
                current.result.totalCount > 0 &&
                countText(current.result)}
            </p>
          </div>
          {filtered && (
            <button type="button" onClick={clear} className={pillOutline}>
              Clear filters
            </button>
          )}
        </div>

        {invalidRange ? (
          <p className="rounded-[20px] border border-line bg-tint px-6 py-12 text-center text-ink">
            Min price must be less than max price.
          </p>
        ) : current.status === 'loading' ? (
          <Loading label="Loading properties…" />
        ) : current.status === 'error' ? (
          <ErrorMessage
            message="We couldn't load properties."
            onRetry={() => setAttempt((n) => n + 1)}
          />
        ) : current.result.totalCount === 0 ? (
          <div className="rounded-[20px] border border-line bg-tint px-6 py-14 text-center">
            <p className="mb-5 text-lg">No properties match your filters.</p>
            <button type="button" onClick={clear} className={pillSolid}>
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-[26px] sm:grid-cols-2 lg:grid-cols-3">
              {current.result.items.map((p) => (
                <PropertyCard
                  key={p.id}
                  property={p}
                  from={`/${search}`}
                  headingLevel={3}
                />
              ))}
            </div>
            <Pagination
              page={current.result.page}
              totalPages={current.result.totalPages}
              hrefFor={(n) => `/${buildExploreSearch(filters, sort, n)}`}
            />
          </>
        )}
      </section>
    </>
  )
}

export default ExplorePage
