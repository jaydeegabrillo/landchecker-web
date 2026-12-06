import type { Filters, ListingType, PropertyType, Sort } from '../api'
import { listingTypeLabel, propertyTypeLabel } from '../lib/labels'
import PriceRange from './PriceRange'
import { inputClass } from './styles'

const field = 'flex min-w-0 flex-col gap-1.5 text-[13px] font-medium text-muted'
const control = inputClass

const sortLabel: Record<Sort, string> = {
  newest: 'Newest',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
}

/**
 * The explore filters. Every control applies on its own: selects on change,
 * the price slider when a handle is released. Changing the listing type
 * clears the price, because sale and rent prices are on different scales.
 */
function FilterBar({
  filters,
  sort,
  onChange,
}: {
  filters: Filters
  sort: Sort
  onChange: (filters: Filters, sort: Sort) => void
}) {
  function set<K extends keyof Filters>(key: K, value: Filters[K]) {
    const next = { ...filters }
    if (value === undefined) delete next[key]
    else next[key] = value
    onChange(next, sort)
  }

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      aria-label="Filters"
      className="grid grid-cols-2 gap-3 rounded-[20px] border border-line bg-white p-[18px] shadow-[0_14px_40px_rgba(42,38,38,0.06)] sm:grid-cols-4 lg:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.6fr)] lg:items-end lg:gap-4"
    >
      <label className={field}>
        Listing type
        <select
          className={control}
          value={filters.listing_type ?? ''}
          onChange={(e) => {
            const next = { ...filters }
            delete next.min_price
            delete next.max_price
            const type = e.target.value as ListingType | ''
            if (type) next.listing_type = type
            else delete next.listing_type
            onChange(next, sort)
          }}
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
      <div className="col-span-2 sm:col-span-4 lg:col-span-1">
        <PriceRange
          key={`${filters.listing_type}|${filters.min_price}|${filters.max_price}`}
          listingType={filters.listing_type}
          min={filters.min_price}
          max={filters.max_price}
          onCommit={(range) => {
            const next = { ...filters }
            delete next.min_price
            delete next.max_price
            onChange({ ...next, ...range }, sort)
          }}
        />
      </div>
    </form>
  )
}

export default FilterBar
