import { useId, useState } from 'react'
import type { ListingType } from '../api'
import { formatPrice } from '../lib/price'
import { priceScale, rangeLabel, toPriceFilter } from '../lib/priceRange'

type PriceFilter = { min_price?: number; max_price?: number }

/**
 * A two-handle price slider. Dragging updates the label; the range is applied
 * when a handle is released (pointer up, or key up after an arrow key). Until
 * the user moves a handle, the label shows the applied prices as they are in
 * the address, even off the scale. Remount it (key) when those prices or the
 * listing type change.
 */
function PriceRange({
  listingType,
  min,
  max,
  onCommit,
}: {
  listingType?: ListingType
  min?: number
  max?: number
  onCommit: (range: PriceFilter) => void
}) {
  const scale = priceScale(listingType)
  const clamp = (n: number) => Math.min(Math.max(n, 0), scale.max)
  const [lo, setLo] = useState(clamp(min ?? 0))
  const [hi, setHi] = useState(clamp(max ?? scale.max))
  const [touched, setTouched] = useState(false)
  const [dirty, setDirty] = useState(false)
  const labelId = useId()

  const shown: PriceFilter = touched
    ? toPriceFilter(lo, hi, scale)
    : { min_price: min, max_price: max }
  const full = (n: number) => formatPrice(n, listingType ?? 'sale')

  function commit() {
    if (!dirty) return
    setDirty(false)
    onCommit(toPriceFilter(lo, hi, scale))
  }

  function moved(set: (n: number) => void, n: number) {
    set(n)
    setTouched(true)
    setDirty(true)
  }

  const handle = {
    type: 'range' as const,
    min: 0,
    max: scale.max,
    step: scale.step,
    onPointerUp: commit,
    onKeyUp: commit,
    className: 'price-range absolute inset-0 w-full',
  }
  const left = (lo / scale.max) * 100
  const right = 100 - (hi / scale.max) * 100

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="flex min-w-0 flex-col gap-1.5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <span id={labelId} className="text-[13px] font-medium text-muted">
          Price
        </span>
        <span className="truncate text-sm font-semibold text-ink">
          {rangeLabel(shown.min_price, shown.max_price, scale)}
        </span>
      </div>
      <div className="relative h-12">
        <div className="absolute inset-x-[11px] top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-tint-2">
          <div
            className="absolute inset-y-0 rounded-full bg-brand"
            style={{ left: `${left}%`, right: `${right}%` }}
          />
        </div>
        <input
          {...handle}
          aria-label="Minimum price"
          aria-valuetext={
            shown.min_price === undefined ? 'No minimum' : full(shown.min_price)
          }
          value={lo}
          // Lift the min handle when both sit at the top end, so it can move.
          style={{ zIndex: lo > scale.max / 2 ? 2 : 1 }}
          onChange={(e) => moved(setLo, Math.min(Number(e.target.value), hi))}
        />
        <input
          {...handle}
          aria-label="Maximum price"
          aria-valuetext={
            shown.max_price === undefined ? 'No maximum' : full(shown.max_price)
          }
          value={hi}
          onChange={(e) => moved(setHi, Math.max(Number(e.target.value), lo))}
        />
      </div>
    </div>
  )
}

export default PriceRange
