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
