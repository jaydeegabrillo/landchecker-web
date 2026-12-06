import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  createProperty,
  type ListingType,
  type NewProperty,
  type PropertyType,
} from '../api'
import { useAuth } from '../auth/AuthContext'
import { errorMessage, fieldErrors } from '../auth/messages'
import { FormAlert } from '../components/AuthCard'
import PropertyArt from '../components/PropertyArt'
import { inputClass, pillOutline, primaryButton } from '../components/styles'
import { listingTypeLabel, propertyTypeLabel } from '../lib/labels'

type Field = keyof NewProperty
type Errors = Partial<Record<Field, string>>

const fieldLabel: Record<Field, string> = {
  title: 'Title',
  description: 'Description',
  listing_type: 'Listing type',
  property_type: 'Property type',
  price: 'Price',
  rooms: 'Bedrooms',
  address: 'Address',
  suburb_or_city: 'Suburb or city',
  contact_name: 'Contact name',
  contact_email: 'Contact email',
  contact_phone: 'Contact phone',
}

/** A label, its control, and the API's message for it. */
function Labelled({
  id,
  field,
  label,
  error,
  children,
}: {
  id: string
  field: Field
  /** Shown instead of the field's name, e.g. with "(optional)". */
  label?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label ?? fieldLabel[field]}
      </label>
      {children}
      {error && <p className="text-sm text-brand-text">{error}</p>}
    </div>
  )
}

function LogInPrompt() {
  return (
    <div className="mx-auto max-w-xl rounded-3xl border border-line bg-linear-160 from-tint to-tint-2 px-6 py-12 text-center sm:py-14">
      <PropertyArt type="house" className="mx-auto mb-6 w-32" />
      <h2 className="text-xl font-semibold">Log in to list your property</h2>
      <p className="mx-auto mt-2 mb-7 max-w-sm text-muted">
        Listings belong to an account, so only you can change them later.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Link to="/login" state={{ from: '/sell' }} className={primaryButton}>
          Log in
        </Link>
        <Link to="/register" className={pillOutline}>
          Create an account
        </Link>
      </div>
    </div>
  )
}

/** "Sell": a form to list your own property (POST /properties). */
function SellPage() {
  const { user, authed } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({
    title: '',
    description: '',
    listing_type: 'sale' as ListingType,
    property_type: 'house' as PropertyType,
    price: '',
    rooms: '',
    address: '',
    suburb_or_city: '',
    // Buyers contact the seller with these; they start as the account's own.
    contact_name: user?.name ?? '',
    contact_email: user?.email ?? '',
    contact_phone: '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const set =
    (field: keyof typeof values) => (e: { target: { value: string } }) =>
      setValues((v) => ({ ...v, [field]: e.target.value }))
  const number = (text: string) => (text.trim() === '' ? null : Number(text))
  const optional = (text: string) => text.trim() || null

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setSubmitting(true)
    setErrors({})
    setFormError(null)
    try {
      const created = await authed((token) =>
        createProperty(token, {
          ...values,
          title: values.title.trim(),
          description: values.description.trim(),
          address: values.address.trim(),
          suburb_or_city: values.suburb_or_city.trim(),
          price: number(values.price),
          rooms: number(values.rooms),
          contact_name: values.contact_name.trim(),
          contact_email: optional(values.contact_email),
          contact_phone: optional(values.contact_phone),
        }),
      )
      navigate(`/properties/${created.id}`)
    } catch (err) {
      const found = fieldErrors(err, fieldLabel)
      if (Object.keys(found).length > 0) setErrors(found)
      else setFormError(errorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-8 sm:py-14">
      <h1 className="mb-2 text-3xl font-bold tracking-tight sm:text-4xl">
        Sell or lease your property
      </h1>
      <p className="mb-8 text-muted">
        Fill in the details and your listing goes live straight away.
      </p>
      {!user ? (
        <LogInPrompt />
      ) : (
        <form
          noValidate
          onSubmit={onSubmit}
          className="space-y-5 rounded-3xl border border-line bg-white p-6 sm:p-9"
        >
          {formError && <FormAlert message={formError} />}
          <Labelled id="sell-title" field="title" error={errors.title}>
            <input
              id="sell-title"
              className={inputClass}
              value={values.title}
              onChange={set('title')}
            />
          </Labelled>
          <Labelled
            id="sell-description"
            field="description"
            error={errors.description}
          >
            <textarea
              id="sell-description"
              rows={4}
              className={`${inputClass} h-auto py-3`}
              value={values.description}
              onChange={set('description')}
            />
          </Labelled>
          <div className="grid gap-5 sm:grid-cols-2">
            <Labelled
              id="sell-listing-type"
              field="listing_type"
              error={errors.listing_type}
            >
              <select
                id="sell-listing-type"
                className={inputClass}
                value={values.listing_type}
                onChange={set('listing_type')}
              >
                {(Object.keys(listingTypeLabel) as ListingType[]).map((t) => (
                  <option key={t} value={t}>
                    {listingTypeLabel[t]}
                  </option>
                ))}
              </select>
            </Labelled>
            <Labelled
              id="sell-property-type"
              field="property_type"
              error={errors.property_type}
            >
              <select
                id="sell-property-type"
                className={inputClass}
                value={values.property_type}
                onChange={set('property_type')}
              >
                {(Object.keys(propertyTypeLabel) as PropertyType[]).map((t) => (
                  <option key={t} value={t}>
                    {propertyTypeLabel[t]}
                  </option>
                ))}
              </select>
            </Labelled>
            <Labelled id="sell-price" field="price" error={errors.price}>
              <input
                id="sell-price"
                type="number"
                min={0}
                inputMode="numeric"
                placeholder={
                  values.listing_type === 'rent' ? 'Per week' : 'e.g. 850000'
                }
                className={inputClass}
                value={values.price}
                onChange={set('price')}
              />
            </Labelled>
            <Labelled id="sell-rooms" field="rooms" error={errors.rooms}>
              <input
                id="sell-rooms"
                type="number"
                min={0}
                inputMode="numeric"
                className={inputClass}
                value={values.rooms}
                onChange={set('rooms')}
              />
            </Labelled>
          </div>
          <Labelled id="sell-address" field="address" error={errors.address}>
            <input
              id="sell-address"
              autoComplete="street-address"
              className={inputClass}
              value={values.address}
              onChange={set('address')}
            />
          </Labelled>
          <Labelled
            id="sell-suburb"
            field="suburb_or_city"
            error={errors.suburb_or_city}
          >
            <input
              id="sell-suburb"
              className={inputClass}
              value={values.suburb_or_city}
              onChange={set('suburb_or_city')}
            />
          </Labelled>
          <fieldset className="space-y-5 border-t border-line pt-6">
            <legend className="float-left mb-1 w-full text-lg font-semibold">
              How buyers contact you
            </legend>
            <p className="clear-both text-sm text-muted">
              Shown on your listing. Give an email, a phone number, or both.
            </p>
            <Labelled
              id="sell-contact-name"
              field="contact_name"
              error={errors.contact_name}
            >
              <input
                id="sell-contact-name"
                autoComplete="name"
                className={inputClass}
                value={values.contact_name}
                onChange={set('contact_name')}
              />
            </Labelled>
            <div className="grid gap-5 sm:grid-cols-2">
              <Labelled
                id="sell-contact-email"
                field="contact_email"
                error={errors.contact_email}
              >
                <input
                  id="sell-contact-email"
                  type="email"
                  autoComplete="email"
                  className={inputClass}
                  value={values.contact_email}
                  onChange={set('contact_email')}
                />
              </Labelled>
              <Labelled
                id="sell-contact-phone"
                field="contact_phone"
                label="Contact phone (optional)"
                error={errors.contact_phone}
              >
                <input
                  id="sell-contact-phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="e.g. 0412 345 678"
                  className={inputClass}
                  value={values.contact_phone}
                  onChange={set('contact_phone')}
                />
              </Labelled>
            </div>
          </fieldset>
          <button
            type="submit"
            disabled={submitting}
            className={`${primaryButton} w-full`}
          >
            {submitting ? 'Publishing…' : 'Publish listing'}
          </button>
        </form>
      )}
    </div>
  )
}

export default SellPage
