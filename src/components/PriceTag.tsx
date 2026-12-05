import type { Property } from '../api'
import { effectivePrice, formatPrice } from '../lib/price'

function PriceTag({
  property,
  size = 'md',
}: {
  property: Property
  size?: 'md' | 'lg'
}) {
  const discounted = property.discount_price !== null
  return (
    <p className="flex flex-wrap items-baseline gap-x-2.5">
      <span
        data-testid="price"
        className={`font-bold tracking-tight text-ink ${size === 'lg' ? 'text-4xl' : 'text-[26px]'}`}
      >
        {formatPrice(effectivePrice(property), 'sale')}
        {property.listing_type === 'rent' && (
          <span className="text-[15px] font-medium tracking-normal text-muted">
            {' '}
            /week
          </span>
        )}
      </span>
      {discounted && (
        <>
          <span className="sr-only">was</span>
          <s className="text-[15px] text-muted">
            {formatPrice(property.price, property.listing_type)}
          </s>
        </>
      )}
    </p>
  )
}

export default PriceTag
