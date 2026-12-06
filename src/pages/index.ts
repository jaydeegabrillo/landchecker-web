// Every page, each loaded on its first visit (see lazyPage).
import { lazyPage } from '../lib/lazyPage'

export const HomePage = lazyPage(() => import('./HomePage'))
export const PropertiesPage = lazyPage(() => import('./PropertiesPage'))
export const PropertyDetailPage = lazyPage(() => import('./PropertyDetailPage'))
export const WatchlistPage = lazyPage(() => import('./WatchlistPage'))
export const LoginPage = lazyPage(() => import('./LoginPage'))
export const RegisterPage = lazyPage(() => import('./RegisterPage'))
export const AccountPage = lazyPage(() => import('./AccountPage'))
export const SellPage = lazyPage(() => import('./SellPage'))
export const MyListingsPage = lazyPage(() => import('./MyListingsPage'))
export const NotFoundPage = lazyPage(() => import('./NotFoundPage'))

/** Loads the code of every page now. */
export function preloadPages() {
  return Promise.all(
    [
      HomePage,
      PropertiesPage,
      PropertyDetailPage,
      WatchlistPage,
      LoginPage,
      RegisterPage,
      AccountPage,
      SellPage,
      MyListingsPage,
      NotFoundPage,
    ].map((page) => page.preload()),
  )
}
