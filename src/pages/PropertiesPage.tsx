import { useEffect, useId, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import {
  PAGE_SIZE,
  listProperties,
  type Filters,
  type PageResult,
  type Property,
  type Sort,
} from '../api'
import FilterSidebar from '../components/FilterSidebar'
import { ErrorMessage, Loading } from '../components/LoadState'
import Pagination from '../components/Pagination'
import PropertyCard from '../components/PropertyCard'
import { inputClass, pillOutline, pillSolid } from '../components/styles'
import { buildExploreSearch, parseExploreParams } from '../explore/searchParams'

type Load =
  | { status: 'loading'; key: string }
  | { status: 'ready'; key: string; result: PageResult<Property> }
  | { status: 'error'; key: string }

const sortLabel: Record<Sort, string> = {
  newest: 'Newest',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
}

/** "Showing 1–9 of 30" for the page of results on screen. */
function countText(result: PageResult<Property>) {
  const first = (result.page - 1) * PAGE_SIZE + 1
  const last = first + result.items.length - 1
  return `Showing ${first}–${last} of ${result.totalCount}`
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
  const { filters, sort, page } = parseExploreParams(params)
  const search = buildExploreSearch(filters, sort, page)
  const invalidRange =
    filters.min_price !== undefined &&
    filters.max_price !== undefined &&
    filters.min_price > filters.max_price

  const [attempt, setAttempt] = useState(0)
  const loadKey = `${search}#${attempt}`
  const [load, setLoad] = useState<Load>({ status: 'loading', key: loadKey })
  const [filtersOpen, setFiltersOpen] = useState(false)
  const panelId = useId()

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
      pathname: '/properties',
      search: buildExploreSearch(nextFilters, nextSort, nextPage),
    })
  }

  const clear = () => go({}, sort)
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
              current.status === 'ready' &&
              current.result.totalCount > 0 &&
              countText(current.result)}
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
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {current.result.items.map((p) => (
                  <PropertyCard
                    key={p.id}
                    property={p}
                    from={`/properties${search}`}
                  />
                ))}
              </div>
              <Pagination
                page={current.result.page}
                totalPages={current.result.totalPages}
                hrefFor={(n) =>
                  `/properties${buildExploreSearch(filters, sort, n)}`
                }
              />
            </>
          )}
        </section>
      </div>
    </div>
  )
}

export default PropertiesPage
