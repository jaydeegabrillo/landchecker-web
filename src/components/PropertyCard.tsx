import { memo } from 'react'
import { Link } from 'react-router'
import type { Property } from '../api'
import { propertyTypeLabel, roomsText } from '../lib/labels'
import { useLiveProperty } from '../live/LiveUpdatesContext'
import { ListingTypeBadge, LiveBadge, StatusBadge } from './Badges'
import PriceTag from './PriceTag'
import PropertyPhoto from './PropertyPhoto'
import { focusRing } from './styles'
import WatchlistToggle from './WatchlistToggle'

function PropertyCard({
  property,
  from,
  headingLevel = 2,
}: {
  property: Property
  from?: string
  /** 3 when the cards sit under a section heading. */
  headingLevel?: 2 | 3
}) {
  const Heading = headingLevel === 3 ? 'h3' : 'h2'
  const { shown, change } = useLiveProperty(property)
  const rooms = roomsText(shown.rooms)
  return (
    <article className="group flex flex-col overflow-hidden rounded-[20px] border border-line bg-white transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(255,94,56,0.14)]">
      <div
        data-testid="property-art"
        className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-linear-160 from-tint to-tint-2"
      >
        <PropertyPhoto property={shown} artClassName="w-[42%]" />
        <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5 pr-14">
          <ListingTypeBadge type={shown.listing_type} />
          {change && <LiveBadge text={change} />}
        </div>
        <div className="absolute top-3 right-3">
          <WatchlistToggle property={shown} variant="icon" />
        </div>
      </div>
      <div className="flex flex-1 flex-col px-[22px] pt-5 pb-[22px]">
        <Heading className="text-[19px] leading-snug font-semibold">
          <Link
            to={`/properties/${shown.id}`}
            state={from !== undefined ? { from } : undefined}
            className={`rounded-sm hover:text-brand-text ${focusRing}`}
          >
            {shown.title}
          </Link>
        </Heading>
        <p className="mt-1.5 text-sm text-muted">{shown.suburb_or_city}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
          <p className="flex gap-x-1.5">
            <span>{propertyTypeLabel[shown.property_type]}</span>
            {rooms && (
              <>
                <span aria-hidden="true">·</span>
                <span>{rooms}</span>
              </>
            )}
          </p>
          <StatusBadge status={shown.status} />
        </div>
        <div className="mt-auto pt-3.5">
          <PriceTag property={shown} />
        </div>
      </div>
    </article>
  )
}

// Memoised: a card re-renders only when its own property or props change, not
// when the list around it does (another page loading, the filters opening).
export default memo(PropertyCard)
