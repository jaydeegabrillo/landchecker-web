import type { ListingType, Property } from '../api/types'

const aud = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
  maximumFractionDigits: 0,
})

/** The price a buyer or renter actually pays: the discount when there is one. */
export function effectivePrice(p: Property): number {
  return p.discount_price ?? p.price
}

export function formatPrice(amount: number, listingType: ListingType): string {
  const text = aud.format(amount)
  return listingType === 'rent' ? `${text} /week` : text
}
