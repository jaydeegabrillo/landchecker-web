import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { Property } from '../api'
import { useWatchlist } from '../watchlist/WatchlistContext'
import { focusRing, pillOutline, pillSolid } from './styles'

const LOGIN_NOTICE = 'Log in to save properties to your watchlist.'

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-5"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
    >
      <path
        strokeLinejoin="round"
        d="M12 20.5s-7.5-4.6-9.4-9.3C1.3 7.9 3.4 4.5 6.9 4.5c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.5 0 5.6 3.4 4.3 6.7-1.9 4.7-9.4 9.3-9.4 9.3Z"
      />
    </svg>
  )
}

function WatchlistToggle({
  property,
  variant,
}: {
  property: Property
  variant: 'icon' | 'button'
}) {
  const { isSaved, toggle, loggedIn } = useWatchlist()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [busy, setBusy] = useState(false)
  const saved = isSaved(property.id)
  const label = saved ? 'Remove from watchlist' : 'Add to watchlist'

  async function onClick() {
    // The watchlist belongs to an account: log in, then come back here.
    if (!loggedIn) {
      navigate('/login', {
        state: { from: pathname + search, notice: LOGIN_NOTICE },
      })
      return
    }
    setBusy(true)
    try {
      await toggle(property)
    } finally {
      setBusy(false)
    }
  }

  if (variant === 'icon') {
    return (
      <button
        type="button"
        aria-label={label}
        aria-pressed={saved}
        title={label}
        disabled={busy}
        onClick={onClick}
        className={`inline-flex size-10 cursor-pointer items-center justify-center rounded-full bg-white text-brand-text shadow-[0_4px_12px_rgba(0,0,0,0.08)] hover:bg-tint disabled:cursor-wait ${focusRing}`}
      >
        <Heart filled={saved} />
      </button>
    )
  }
  return (
    <button
      type="button"
      aria-pressed={saved}
      disabled={busy}
      onClick={onClick}
      className={saved ? `${pillOutline} bg-white` : pillSolid}
    >
      <Heart filled={saved} />
      {label}
    </button>
  )
}

export default WatchlistToggle
