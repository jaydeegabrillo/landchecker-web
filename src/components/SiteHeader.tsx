import { Link, NavLink } from 'react-router'
import logoUrl from '../assets/landchecker-logo.svg'
import { useWatchlist } from '../watchlist/WatchlistContext'
import PropertiesMenu from './PropertiesMenu'
import { focusRing } from './styles'

function SiteHeader() {
  const { count } = useWatchlist()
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
                <span className="inline-block min-w-5 rounded-full bg-brand-text px-1.5 text-center text-xs leading-5 font-bold text-white">
                  {count}
                </span>
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `inline-flex h-8 items-center rounded-full border-[1.5px] border-brand px-2.5 text-sm min-[440px]:h-9 min-[440px]:px-3 min-[440px]:text-[15px] font-semibold text-brand-text hover:bg-tint sm:h-11 sm:px-6 ${
                    isActive ? 'bg-tint' : ''
                  } ${focusRing}`
                }
              >
                Log in
              </NavLink>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  )
}

export default SiteHeader
