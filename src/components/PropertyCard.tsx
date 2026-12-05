import { Link } from 'react-router'
import type { Property, PropertyUpdate } from '../api'
import { propertyTypeLabel, roomsText } from '../lib/labels'
import { applyUpdate, describeUpdate } from '../live/useLiveUpdates'
import { ListingTypeBadge, LiveBadge, StatusBadge } from './Badges'
import PriceTag from './PriceTag'
import WatchlistToggle from './WatchlistToggle'

function PropertyCard({
  property,
  update,
  from,
}: {
  property: Property
  update?: PropertyUpdate
  from?: string
}) {
  const shown = applyUpdate(property, update)
  const change = update ? describeUpdate(property, update) : null
  const rooms = roomsText(shown.rooms)
  return (
    <article className="relative flex flex-col gap-3 rounded-xl bg-white p-5 shadow-sm ring-1 ring-black/5 transition hover:shadow-md">
      <div className="flex flex-wrap items-center gap-2 pr-12">
        <ListingTypeBadge type={shown.listing_type} />
        <StatusBadge status={shown.status} />
        {change && <LiveBadge text={change} />}
      </div>
      <div className="absolute top-4 right-4">
        <WatchlistToggle property={shown} variant="icon" />
      </div>
      <h2 className="text-lg leading-snug font-semibold">
        <Link
          to={`/properties/${shown.id}`}
          state={from !== undefined ? { from } : undefined}
          className="rounded-sm hover:text-brand-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {shown.title}
        </Link>
      </h2>
      <p className="text-sm text-gray-700">
        {shown.address.suburb}, {shown.address.state}
      </p>
      <PriceTag property={shown} />
      <p className="mt-auto flex flex-wrap gap-x-3 text-sm text-gray-700">
        <span>{propertyTypeLabel[shown.property_type]}</span>
        {rooms && (
          <>
            <span aria-hidden="true">·</span>
            <span>{rooms}</span>
          </>
        )}
      </p>
    </article>
  )
}

export default PropertyCard
