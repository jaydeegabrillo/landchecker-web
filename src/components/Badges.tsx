import type { ListingType, PropertyStatus } from '../api'
import { listingTypeLabel, statusLabel } from '../lib/labels'

const base =
  'inline-flex items-center rounded-full px-2.5 py-1 text-xs leading-none font-semibold'

/** Status chip, shown on every card (Available included). */
export function StatusBadge({ status }: { status: PropertyStatus }) {
  return (
    <span className={`${base} bg-tint text-brand-text`}>
      {statusLabel[status]}
    </span>
  )
}

export function ListingTypeBadge({ type }: { type: ListingType }) {
  return (
    <span className={`${base} bg-brand-text text-white`}>
      {listingTypeLabel[type]}
    </span>
  )
}

/** A live change, e.g. "Price dropped". Announced politely to screen readers. */
export function LiveBadge({ text }: { text: string }) {
  return (
    <span
      role="status"
      className={`${base} border border-brand bg-white text-brand-text`}
    >
      <span
        aria-hidden="true"
        className="mr-1.5 inline-block size-1.5 animate-pulse rounded-full bg-brand"
      />
      {text}
    </span>
  )
}
