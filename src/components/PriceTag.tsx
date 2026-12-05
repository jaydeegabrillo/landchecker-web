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
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span
        data-testid="price"
        className={`font-bold ${size === 'lg' ? 'text-3xl' : 'text-xl'}`}
      >
        {formatPrice(effectivePrice(property), property.listing_type)}
      </span>
      {discounted && (
        <>
          <span className="sr-only">was</span>
          <s className="text-sm text-gray-600">
            {formatPrice(property.price, property.listing_type)}
          </s>
        </>
      )}
    </p>
  )
}

export default PriceTag
