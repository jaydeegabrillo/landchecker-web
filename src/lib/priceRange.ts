import type { ListingType } from '../api/types'

export type PriceScale = { max: number; step: number; suffix: string }

const saleScale: PriceScale = { max: 3000000, step: 25000, suffix: '' }
const rentScale: PriceScale = { max: 2000, step: 50, suffix: ' /wk' }

/** The slider's scale: weekly rent, or sale prices (also used for "Any"). */
export function priceScale(listingType?: ListingType): PriceScale {
  return listingType === 'rent' ? rentScale : saleScale
}

const whole = new Intl.NumberFormat('en-AU', { maximumFractionDigits: 0 })
const upTo2 = new Intl.NumberFormat('en-AU', { maximumFractionDigits: 2 })

/** A compact price for the slider label: $800, $400k, $1.25M. */
export function shortPrice(amount: number): string {
  if (amount >= 1000000) return `$${upTo2.format(amount / 1000000)}M`
  if (amount >= 10000) return `$${whole.format(Math.round(amount / 1000))}k`
  return `$${whole.format(amount)}`
}

export function rangeLabel(
  min: number | undefined,
  max: number | undefined,
  scale: PriceScale,
): string {
  const s = scale.suffix
  if (min === undefined && max === undefined) return 'Any price'
  if (max === undefined) return `${shortPrice(min!)}+${s}`
  if (min === undefined) return `Up to ${shortPrice(max)}${s}`
  return `${shortPrice(min)} – ${shortPrice(max)}${s}`
}

/** The filter for a slider position; an end at its limit means no limit. */
export function toPriceFilter(
  min: number,
  max: number,
  scale: PriceScale,
): { min_price?: number; max_price?: number } {
  const filter: { min_price?: number; max_price?: number } = {}
  if (min > 0) filter.min_price = min
  if (max < scale.max) filter.max_price = max
  return filter
}
