import type { ListingType, PropertyStatus } from '../api'
import { listingTypeLabel, statusLabel } from '../lib/labels'

const base =
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold'

const statusStyle: Record<PropertyStatus, string> = {
  available: 'bg-green-100 text-green-900',
  under_offer: 'bg-amber-100 text-amber-900',
  sold: 'bg-gray-200 text-gray-800',
  leased: 'bg-gray-200 text-gray-800',
}

export function StatusBadge({ status }: { status: PropertyStatus }) {
  return (
    <span className={`${base} ${statusStyle[status]}`}>
      {statusLabel[status]}
    </span>
  )
}

export function ListingTypeBadge({ type }: { type: ListingType }) {
  return (
    <span className={`${base} bg-ink text-white`}>
      {listingTypeLabel[type]}
    </span>
  )
}

/** A live change, e.g. "Price dropped". Announced politely to screen readers. */
export function LiveBadge({ text }: { text: string }) {
  return (
    <span role="status" className={`${base} bg-brand text-ink`}>
      <span
        aria-hidden="true"
        className="mr-1.5 inline-block size-1.5 animate-pulse rounded-full bg-ink"
      />
      {text}
    </span>
  )
}
