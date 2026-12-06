import { useId, useState } from 'react'
import {
  useLocation,
  useNavigate,
  useNavigationType,
  useSearchParams,
} from 'react-router'
import type { Filters, Sort } from '../api'
import FilterSidebar from '../components/FilterSidebar'
import { ErrorMessage, Loading } from '../components/LoadState'
import LoadMoreTrigger from '../components/LoadMoreTrigger'
import PropertyCard from '../components/PropertyCard'
import { inputClass, pillOutline, pillSolid } from '../components/styles'
import { buildExploreSearch, parseExploreParams } from '../explore/searchParams'
import { useInfiniteProperties } from '../explore/useInfiniteProperties'

const sortLabel: Record<Sort, string> = {
  newest: 'Newest',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
}

function pageHeading(filters: Filters): string {
  if (filters.listing_type === 'sale') return 'Properties for sale'
  if (filters.listing_type === 'rent') return 'Properties for rent'
  return 'All properties'
}

/** The price range counts as one filter. */
function activeFilterCount(filters: Filters): number {
  const { min_price, max_price, ...rest } = filters
  const price = min_price !== undefined || max_price !== undefined ? 1 : 0
  return Object.keys(rest).length + price
}

function PropertiesPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const navigationType = useNavigationType()
  const { filters, sort } = parseExploreParams(params)
  const search = buildExploreSearch(filters, sort)
  const invalidRange =
    filters.min_price !== undefined &&
    filters.max_price !== undefined &&
    filters.min_price > filters.max_price

  // Coming back (Back button, or "Back to results" on a property) picks up
  // where the reader left off.
  const restore =
    navigationType === 'POP' ||
    (location.state as { restoreResults?: boolean } | null)?.restoreResults ===
      true
  const { state, hasMore, loadMore, retry } = useInfiniteProperties(search, {
    enabled: !invalidRange,
    restore,
  })
  const [filtersOpen, setFiltersOpen] = useState(false)
  const panelId = useId()

  function go(nextFilters: Filters, nextSort: Sort) {
    navigate({
      pathname: '/properties',
      search: buildExploreSearch(nextFilters, nextSort),
    })
  }

  const clear = () => go({}, sort)
  const from = `/properties${search}`
  const count = activeFilterCount(filters)

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pt-10 pb-20 sm:px-8 sm:pt-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-[40px]">
            {pageHeading(filters)}
          </h1>
          <p className="mt-2 min-h-7 text-[17px] text-muted">
            {!invalidRange &&
              state.status === 'ready' &&
              state.results.totalCount > 0 &&
              `Showing ${state.results.items.length} of ${state.results.totalCount}`}
          </p>
        </div>
        <div className="flex w-full items-end gap-3 sm:w-auto">
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls={panelId}
            onClick={() => setFiltersOpen((o) => !o)}
            className={`${pillOutline} lg:hidden`}
          >
            {count > 0 ? `Filters (${count})` : 'Filters'}
          </button>
          <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-[13px] font-medium text-muted sm:w-56 sm:flex-none">
            Sort by
            <select
              className={inputClass}
              value={sort}
              onChange={(e) => go(filters, e.target.value as Sort)}
            >
              {(Object.keys(sortLabel) as Sort[]).map((s) => (
                <option key={s} value={s}>
                  {sortLabel[s]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[288px_minmax(0,1fr)]">
        <aside
          id={panelId}
          aria-label="Filters"
          className={`${filtersOpen ? '' : 'hidden'} lg:sticky lg:top-24 lg:block`}
        >
          <FilterSidebar
            filters={filters}
            onChange={(f) => go(f, sort)}
            onClear={clear}
          />
        </aside>

        <section aria-label="Results">
          {invalidRange ? (
            <p className="rounded-[20px] border border-line bg-tint px-6 py-12 text-center text-ink">
              Min price must be less than max price.
            </p>
          ) : state.status === 'loading' ? (
            <Loading label="Loading properties…" />
          ) : state.status === 'error' ? (
            <ErrorMessage
              message="We couldn't load properties."
              onRetry={retry}
            />
          ) : state.results.totalCount === 0 ? (
            <div className="rounded-[20px] border border-line bg-tint px-6 py-14 text-center">
              <p className="mb-5 text-lg">No properties match your filters.</p>
              <button type="button" onClick={clear} className={pillSolid}>
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {state.results.items.map((p) => (
                  <PropertyCard key={p.id} property={p} from={from} />
                ))}
              </div>
              {state.more === 'loading' ? (
                <Loading label="Loading more properties…" />
              ) : state.more === 'error' ? (
                <ErrorMessage
                  message="We couldn't load more properties."
                  onRetry={loadMore}
                />
              ) : hasMore ? (
                // A new marker per page, so it checks again even when the end never
                // left the screen.
                <LoadMoreTrigger
                  key={state.results.page}
                  onVisible={loadMore}
                />
              ) : (
                <p className="py-12 text-center text-muted">
                  {`That's all ${state.results.totalCount} ${state.results.totalCount === 1 ? 'property' : 'properties'}.`}
                </p>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}

export default PropertiesPage
