import type { ListingType, PropertyStatus, PropertyType } from '../api/types'

export const propertyTypeLabel: Record<PropertyType, string> = {
  house: 'House',
  apartment: 'Apartment',
  townhouse: 'Townhouse',
  unit: 'Unit',
  land: 'Land',
}

export const listingTypeLabel: Record<ListingType, string> = {
  sale: 'For sale',
  rent: 'For rent',
}

export const statusLabel: Record<PropertyStatus, string> = {
  available: 'Available',
  under_offer: 'Under offer',
  sold: 'Sold',
  leased: 'Leased',
}

/** "3 bedrooms", "1 bedroom", or null for land (no rooms). */
export function roomsText(rooms: number): string | null {
  if (rooms === 0) return null
  return rooms === 1 ? '1 bedroom' : `${rooms} bedrooms`
}
