import { useState } from 'react'
import type { Property, PropertyImage } from '../api'
import PropertyArt from './PropertyArt'

/**
 * A listing's photo, filling its (positioned) parent. Listings without
 * photos, and photos that fail to load, show the property type's line
 * drawing instead of the API's "No photo" placeholder.
 */
function PropertyPhoto({
  property,
  image = property.images[0],
  artClassName,
  alt = '',
}: {
  property: Property
  /** Which photo; the cover by default. */
  image?: PropertyImage
  artClassName: string
  /** Empty (decorative) by default. */
  alt?: string
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  if (!image || failedUrl === image.url)
    return (
      <PropertyArt type={property.property_type} className={artClassName} />
    )
  return (
    <img
      src={image.url}
      alt={alt}
      loading="lazy"
      onError={() => setFailedUrl(image.url)}
      className="absolute inset-0 size-full object-cover"
    />
  )
}

export default PropertyPhoto
