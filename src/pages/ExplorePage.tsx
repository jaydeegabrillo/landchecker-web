import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import {
  listProperties,
  type Filters,
  type PageResult,
  type Property,
  type Sort,
} from '../api'
import FilterBar from '../components/FilterBar'
import { ErrorMessage, Loading } from '../components/LoadState'
import Pagination from '../components/Pagination'
import PropertyCard from '../components/PropertyCard'
import { focusRing } from '../components/styles'
import { buildExploreSearch, parseExploreParams } from '../explore/searchParams'
import { useLiveUpdates } from '../live/useLiveUpdates'

type Load =
  | { status: 'loading'; key: string }
  | { status: 'ready'; key: string; result: PageResult<Property> }
  | { status: 'error'; key: string }

function countText(n: number) {
  return n === 1 ? '1 property' : `${n} properties`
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
  const updates = useLiveUpdates()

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

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">
      <h1 className="mb-6 text-3xl font-bold">Explore properties</h1>
      <FilterBar
        key={search}
        filters={filters}
        sort={sort}
        onChange={(f, s) => go(f, s)}
        onClear={clear}
      />

      <section aria-label="Results" className="mt-6">
        {invalidRange ? (
          <p className="py-12 text-center text-gray-700">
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
          <div className="py-12 text-center">
            <p className="mb-4 text-gray-700">
              No properties match your filters.
            </p>
            <button
              type="button"
              onClick={clear}
              className={`h-10 cursor-pointer rounded-md bg-brand px-5 font-semibold text-ink hover:brightness-95 ${focusRing}`}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-gray-700">
              {countText(current.result.totalCount)}
            </p>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {current.result.items.map((p) => (
                <PropertyCard
                  key={p.id}
                  property={p}
                  update={updates.get(p.id)}
                  from={`/${search}`}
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
    </div>
  )
}

export default ExplorePage
