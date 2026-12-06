import { useId, useState } from 'react'
import type { Filters, ListingType, PropertyType } from '../api'
import { listingTypeLabel, propertyTypeLabel } from '../lib/labels'
import PriceRange from './PriceRange'
import { inputClass, linkClass, pillSolid } from './styles'

const field = 'flex min-w-0 flex-col gap-1.5 text-[13px] font-medium text-muted'

/**
 * The listing filters, stacked for the left sidebar. The search text applies
 * on Enter or the Search button; every other control applies on
 * its own: selects on change, the price slider when a handle is released.
 * Changing the listing type clears the price, because sale and rent prices
 * are on different scales.
 */
function FilterSidebar({
  filters,
  onChange,
  onClear,
}: {
  filters: Filters
  onChange: (filters: Filters) => void
  onClear: () => void
}) {
  const searchId = useId()

  function set<K extends keyof Filters>(key: K, value: Filters[K]) {
    const next = { ...filters }
    if (value === undefined) delete next[key]
    else next[key] = value
    onChange(next)
  }

  // The search text applies on Enter or the Search button, not on every key.
  const [text, setText] = useState(filters.q ?? '')
  const [shownQ, setShownQ] = useState(filters.q)
  if (shownQ !== filters.q) {
    // The address changed (Clear filters, Back): show its search instead.
    setShownQ(filters.q)
    setText(filters.q ?? '')
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        set('q', text.trim() || undefined)
      }}
      className="flex flex-col gap-5 rounded-[20px] border border-line bg-white p-5 shadow-[0_14px_40px_rgba(42,38,38,0.05)]"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold">Filters</h2>
        {Object.keys(filters).length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className={`cursor-pointer text-sm ${linkClass}`}
          >
            Clear filters
          </button>
        )}
      </div>
      <div className={field}>
        <label htmlFor={searchId}>Search</label>
        <div className="flex gap-2">
          <input
            id={searchId}
            type="search"
            className={inputClass}
            placeholder="Suburb, street or keyword"
            maxLength={100}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="submit" className={`${pillSolid} shrink-0 px-4`}>
            Search
          </button>
        </div>
      </div>
      <label className={field}>
        Listing type
        <select
          className={inputClass}
          value={filters.listing_type ?? ''}
          onChange={(e) => {
            const next = { ...filters }
            delete next.min_price
            delete next.max_price
            const type = e.target.value as ListingType | ''
            if (type) next.listing_type = type
            else delete next.listing_type
            onChange(next)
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
          className={inputClass}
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
        Bedrooms
        <select
          className={inputClass}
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
      <PriceRange
        key={`${filters.listing_type}|${filters.min_price}|${filters.max_price}`}
        listingType={filters.listing_type}
        min={filters.min_price}
        max={filters.max_price}
        onCommit={(range) => {
          const next = { ...filters }
          delete next.min_price
          delete next.max_price
          onChange({ ...next, ...range })
        }}
      />
    </form>
  )
}

export default FilterSidebar
