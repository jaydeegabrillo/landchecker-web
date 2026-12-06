import { Link, NavLink, useLocation } from 'react-router'
import logoUrl from '../assets/landchecker-logo.svg'
import { useAuth } from '../auth/AuthContext'
import { useWatchlist } from '../watchlist/WatchlistContext'
import PropertiesMenu from './PropertiesMenu'
import { focusRing } from './styles'

function SiteHeader() {
  const { count } = useWatchlist()
  const { user } = useAuth()
  const { pathname, search } = useLocation()
  // Log in returns here afterwards, except from the auth pages themselves.
  const from = ['/login', '/register'].includes(pathname)
    ? undefined
    : pathname + search
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:h-[76px] sm:px-8">
        <Link to="/" className={`shrink-0 rounded-sm ${focusRing}`}>
          <img
            src={logoUrl}
            alt="Landchecker"
            className="h-4 w-auto min-[440px]:h-6 sm:h-[30px]"
          />
        </Link>
        <nav aria-label="Main">
          <ul className="flex items-center gap-2 min-[440px]:gap-5 sm:gap-8">
            <li>
              <PropertiesMenu />
            </li>
            <li>
              <NavLink
                to="/watchlist"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-sm py-1 text-sm font-medium min-[440px]:text-[15px] sm:text-base ${
                    isActive
                      ? 'text-brand-text underline decoration-brand decoration-2 underline-offset-[10px]'
                      : 'text-ink hover:text-brand-text'
                  } ${focusRing}`
                }
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className="size-5 min-[440px]:hidden"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinejoin="round"
                    d="M12 20.5s-7.5-4.6-9.4-9.3C1.3 7.9 3.4 4.5 6.9 4.5c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.5 0 5.6 3.4 4.3 6.7-1.9 4.7-9.4 9.3-9.4 9.3Z"
                  />
                </svg>
                <span className="sr-only min-[440px]:not-sr-only">
                  Watchlist
                </span>
                {user && (
                  <span className="inline-block min-w-5 rounded-full bg-brand-text px-1.5 text-center text-xs leading-5 font-bold text-white">
                    {count}
                  </span>
                )}
              </NavLink>
            </li>
            <li>
              {user ? (
                <NavLink
                  to="/account"
                  aria-label={`Account: ${user.name}`}
                  className={({ isActive }) =>
                    `inline-flex h-8 items-center rounded-full border-[1.5px] border-brand gap-1.5 px-2.5 text-sm min-[440px]:h-9 min-[440px]:px-3 min-[440px]:text-[15px] font-semibold text-brand-text hover:bg-tint sm:h-11 max-w-[11rem] sm:px-5 ${isActive ? 'bg-tint' : ''} ${focusRing}`
                  }
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="size-4 shrink-0 sm:size-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="12" cy="8" r="4" />
                    <path
                      strokeLinecap="round"
                      d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5"
                    />
                  </svg>
                  <span className="sr-only truncate min-[440px]:not-sr-only">
                    {user.name.trim().split(/\s+/)[0]}
                  </span>
                </NavLink>
              ) : (
                <NavLink
                  to="/login"
                  state={from ? { from } : undefined}
                  className={({ isActive }) =>
                    `inline-flex h-8 items-center rounded-full border-[1.5px] border-brand px-2.5 text-sm min-[440px]:h-9 min-[440px]:px-3 min-[440px]:text-[15px] font-semibold text-brand-text hover:bg-tint sm:h-11 sm:px-6 ${isActive ? 'bg-tint' : ''} ${focusRing}`
                  }
                >
                  Log in
                </NavLink>
              )}
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}

export default SiteHeader
