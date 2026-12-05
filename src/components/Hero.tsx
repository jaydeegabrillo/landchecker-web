import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { listProperties } from '../api'
import { pillGhost, pillSolid } from './styles'

interface Counts {
  all: number
  sale: number
  rent: number
}

/** Loads the three listing counts; null until they arrive (or if they fail). */
function useListingCounts(): Counts | null {
  const [counts, setCounts] = useState<Counts | null>(null)
  useEffect(() => {
    let active = true
    Promise.all([
      listProperties({}, 'newest', 1),
      listProperties({ listing_type: 'sale' }, 'newest', 1),
      listProperties({ listing_type: 'rent' }, 'newest', 1),
    ]).then(
      ([all, sale, rent]) =>
        active &&
        setCounts({
          all: all.totalCount,
          sale: sale.totalCount,
          rent: rent.totalCount,
        }),
      () => {},
    )
    return () => {
      active = false
    }
  }, [])
  return counts
}

function HouseDrawing() {
  return (
    <svg
      viewBox="0 0 200 160"
      aria-hidden="true"
      focusable="false"
      className="w-[62%]"
      fill="none"
      stroke="#ff5e38"
      strokeWidth="4"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M20 80 100 20l80 60" />
      <path d="M40 66v74h120V66" />
      <rect x="84" y="96" width="32" height="44" rx="3" />
      <rect x="54" y="84" width="20" height="20" rx="2" />
      <rect x="126" y="84" width="20" height="20" rx="2" />
      <path d="M140 44V24h16v32" />
    </svg>
  )
}

const chip =
  'absolute rounded-2xl bg-white px-4 py-3 text-sm text-ink shadow-[0_10px_30px_rgba(255,94,56,0.18)]'

function Hero() {
  const counts = useListingCounts()
  const stats: [keyof Counts, string][] = [
    ['all', 'listings'],
    ['sale', 'for sale'],
    ['rent', 'for rent'],
  ]
  return (
    <section className="border-b border-line bg-linear-to-b from-tint to-white">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 pt-12 pb-16 sm:px-8 sm:pt-[72px] sm:pb-20 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <h1 className="text-4xl leading-[1.08] font-bold tracking-tight sm:text-[54px]">
            Find your next place,{' '}
            <span className="block text-brand-text">for sale or for rent</span>
          </h1>
          <p className="mt-5 mb-7 max-w-[520px] text-lg leading-relaxed text-muted sm:text-[19px]">
            Browse homes, apartments and land across Australia. Save the ones
            you like and see price and status changes as they happen.
          </p>
          <div className="flex flex-wrap gap-3.5">
            <Link to="/?listing_type=sale" className={pillSolid}>
              Properties for sale
            </Link>
            <Link to="/?listing_type=rent" className={pillGhost}>
              Properties for rent
            </Link>
          </div>
          <ul
            aria-label="Listing counts"
            className="mt-8 flex gap-9 border-t border-line pt-5 text-sm text-muted"
          >
            {stats.map(([key, label]) => (
              <li key={key}>
                <b className="block min-h-8 text-2xl text-ink">
                  {counts ? counts[key] : ''}
                </b>
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>
        <div
          aria-hidden="true"
          className="relative hidden aspect-[5/4] place-items-center overflow-hidden rounded-3xl bg-[radial-gradient(circle_at_30%_20%,#fff_0,#ffe9e1_60%,#ffd5c7_100%)] sm:grid"
        >
          <HouseDrawing />
          <div className={`${chip} top-7 right-6`}>
            <span className="text-brand">●</span>{' '}
            <b className="text-brand-text">Price dropped</b> · live updates
          </div>
          <div className={`${chip} bottom-7 left-6`}>
            <span className="text-brand">♥</span> Saved to your watchlist
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero
