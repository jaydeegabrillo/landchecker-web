import type { FormEvent } from 'react'
import type { Filters, ListingType, PropertyType, Sort } from '../api'
import { listingTypeLabel, propertyTypeLabel } from '../lib/labels'
import { focusRing } from './styles'

const field = 'flex flex-col gap-1 text-sm font-medium'
const control =
  'h-10 rounded-md border border-gray-500 bg-white px-2 text-base font-normal focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink'

const sortLabel: Record<Sort, string> = {
  newest: 'Newest',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
}

function toNumber(text: string): number | undefined {
  const trimmed = text.trim()
  if (!/^\d+$/.test(trimmed)) return undefined
  return Number(trimmed)
}

/**
 * The explore filters. Selects apply on change; the price range applies on
 * submit (Enter or Apply). The price inputs reset only when the applied
 * price in the URL changes, so a typed value survives a select change and
 * focus stays where it was.
 */
function FilterBar({
  filters,
  sort,
  onChange,
  onClear,
}: {
  filters: Filters
  sort: Sort
  onChange: (filters: Filters, sort: Sort) => void
  onClear: () => void
}) {
  function set<K extends keyof Filters>(key: K, value: Filters[K]) {
    const next = { ...filters }
    if (value === undefined) delete next[key]
    else next[key] = value
    onChange(next, sort)
  }

  function applyPrices(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = { ...filters }
    delete next.min_price
    delete next.max_price
    const form = new FormData(event.currentTarget)
    const min = toNumber(String(form.get('min_price') ?? ''))
    const max = toNumber(String(form.get('max_price') ?? ''))
    if (min !== undefined) next.min_price = min
    if (max !== undefined) next.max_price = max
    onChange(next, sort)
  }

  return (
    <form
      onSubmit={applyPrices}
      aria-label="Filters"
      className="grid grid-cols-2 gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-black/5 sm:grid-cols-3 lg:grid-cols-[repeat(6,minmax(0,1fr))_auto] lg:items-end"
    >
      <label className={field}>
        Listing type
        <select
          className={control}
          value={filters.listing_type ?? ''}
          onChange={(e) =>
            set('listing_type', (e.target.value || undefined) as ListingType)
          }
        >
          <option value="">Any</option>
          {(Object.keys(listingTypeLabel) as ListingType[]).map((t) => (
            <option key={t} value={t}>
              {listingTypeLabel[t]}
            </option>
          ))}
        </select>
      </label>
      <label className={field}>
        Property type
        <select
          className={control}
          value={filters.property_type ?? ''}
          onChange={(e) =>
            set('property_type', (e.target.value || undefined) as PropertyType)
          }
        >
          <option value="">Any</option>
          {(Object.keys(propertyTypeLabel) as PropertyType[]).map((t) => (
            <option key={t} value={t}>
              {propertyTypeLabel[t]}
            </option>
          ))}
        </select>
      </label>
      <label className={field}>
        Rooms
        <select
          className={control}
          value={filters.min_rooms?.toString() ?? ''}
          onChange={(e) =>
            set(
              'min_rooms',
              e.target.value ? Number(e.target.value) : undefined,
            )
          }
        >
          <option value="">Any</option>
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              {n}+
            </option>
          ))}
        </select>
      </label>
      <label className={field}>
        Min price
        <input
          className={control}
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          placeholder="No min"
          key={`min-${filters.min_price ?? ''}`}
          name="min_price"
          defaultValue={filters.min_price ?? ''}
        />
      </label>
      <label className={field}>
        Max price
        <input
          className={control}
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          placeholder="No max"
          key={`max-${filters.max_price ?? ''}`}
          name="max_price"
          defaultValue={filters.max_price ?? ''}
        />
      </label>
      <label className={field}>
        Sort by
        <select
          className={control}
          value={sort}
          onChange={(e) => onChange(filters, e.target.value as Sort)}
        >
          {(Object.keys(sortLabel) as Sort[]).map((s) => (
            <option key={s} value={s}>
              {sortLabel[s]}
            </option>
          ))}
        </select>
      </label>
      <div className="col-span-2 flex items-center gap-3 sm:col-span-3 lg:col-span-1">
        <button
          type="submit"
          className={`h-10 cursor-pointer rounded-md bg-brand px-4 font-semibold text-ink hover:brightness-95 ${focusRing}`}
        >
          Apply
        </button>
        <button
          type="button"
          onClick={onClear}
          className={`h-10 cursor-pointer rounded-md px-2 text-sm font-medium whitespace-nowrap text-brand-text underline underline-offset-2 hover:no-underline ${focusRing}`}
        >
          Clear filters
        </button>
      </div>
    </form>
  )
}

export default FilterBar
