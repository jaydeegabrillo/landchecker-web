import type { Property, PropertyUpdate } from '../api'
import { effectivePrice } from '../lib/price'

export function applyUpdate(p: Property, u?: PropertyUpdate): Property {
  if (!u) return p
  return {
    ...p,
    ...(u.price !== undefined && { price: u.price }),
    ...(u.discount_price !== undefined && { discount_price: u.discount_price }),
    ...(u.status !== undefined && { status: u.status }),
  }
}

const statusText: Record<Property['status'], string> = {
  available: 'Now available',
  under_offer: 'Now under offer',
  sold: 'Now sold',
  leased: 'Now leased',
}

/** The badge text for a live change, or null if nothing visible changed. */
export function describeUpdate(
  before: Property,
  u: PropertyUpdate,
): string | null {
  const after = applyUpdate(before, u)
  if (after.status !== before.status) return statusText[after.status]
  const was = effectivePrice(before)
  const now = effectivePrice(after)
  if (now < was) return 'Price dropped'
  if (now > was) return 'Price changed'
  return null
}
