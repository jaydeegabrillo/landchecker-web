import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { focusRing } from './styles'

const items = [
  { label: 'All properties', to: '/properties' },
  { label: 'For sale', to: '/properties?listing_type=sale' },
  { label: 'For rent', to: '/properties?listing_type=rent' },
  { label: 'Sell', to: '/sell' },
  { label: 'My listings', to: '/my-listings' },
]

/**
 * "Properties" disclosure menu in the header: a button that shows its links.
 * Escape closes it (focus back on the button), as do a click elsewhere,
 * tabbing past it, or choosing an item.
 */
function PropertiesMenu() {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const location = useLocation()
  const onListings = location.pathname.startsWith('/properties')

  useEffect(() => {
    if (!open) return
    function onMouseDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onMouseDown)
    return () => document.removeEventListener('mousedown', onMouseDown)
  }, [open])

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape' && open) {
      setOpen(false)
      buttonRef.current?.focus()
    }
  }

  // Tabbing out of the menu closes it. A blur with no new focus target (Safari
  // does not focus links on click) is left to the outside-click handler, so a
  // click on an item is never cut short.
  function onBlur(e: React.FocusEvent) {
    const next = e.relatedTarget as Node | null
    if (open && next && !rootRef.current?.contains(next)) setOpen(false)
  }

  return (
    <div
      ref={rootRef}
      className="relative"
      onKeyDown={onKeyDown}
      onBlur={onBlur}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex cursor-pointer items-center gap-1 rounded-sm py-1 text-sm font-medium min-[440px]:text-[15px] sm:text-base ${
          onListings
            ? 'text-brand-text underline decoration-brand decoration-2 underline-offset-[10px]'
            : 'text-ink hover:text-brand-text'
        } ${focusRing}`}
      >
        Properties
        <svg
          viewBox="0 0 12 12"
          aria-hidden="true"
          className={`size-3 transition ${open ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="m2.5 4.5 3.5 3.5 3.5-3.5" />
        </svg>
      </button>
      {open && (
        <ul
          id={panelId}
          className="absolute top-full left-1/2 z-20 mt-3 w-48 -translate-x-1/2 rounded-2xl border border-line bg-white p-2 shadow-[0_12px_30px_rgba(255,94,56,0.14)] sm:left-0 sm:translate-x-0"
        >
          {items.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                onClick={() => setOpen(false)}
                className={`block rounded-xl px-4 py-2.5 text-[15px] font-medium text-ink hover:bg-tint hover:text-brand-text ${focusRing}`}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export default PropertiesMenu
