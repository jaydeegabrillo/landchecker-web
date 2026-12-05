import { Link, NavLink } from 'react-router'
import logoUrl from '../assets/landchecker-logo.svg'
import { useWatchlist } from '../watchlist/WatchlistContext'

const navLink = ({ isActive }: { isActive: boolean }) =>
  `inline-flex items-center gap-1.5 rounded-sm px-1 py-1 text-sm font-medium sm:text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
    isActive
      ? 'text-white underline decoration-brand decoration-2 underline-offset-8'
      : 'text-white/80 hover:text-white'
  }`

function SiteHeader() {
  const { count } = useWatchlist()
  return (
    <header className="bg-ink">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
        <Link
          to="/"
          className="shrink-0 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          <img src={logoUrl} alt="Landchecker" className="h-5 w-auto sm:h-7" />
        </Link>
        <nav aria-label="Main">
          <ul className="flex items-center gap-3 sm:gap-6">
            <li>
              <NavLink to="/" end className={navLink}>
                Explore
              </NavLink>
            </li>
            <li>
              <NavLink to="/watchlist" className={navLink}>
                Watchlist
                <span className="min-w-5 rounded-full bg-brand px-1.5 text-center text-xs leading-5 font-bold text-ink">
                  {count}
                </span>
              </NavLink>
            </li>
            <li>
              <NavLink to="/login" className={navLink}>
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
