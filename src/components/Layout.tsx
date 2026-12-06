import { Suspense } from 'react'
import { Outlet } from 'react-router'
import { Loading } from './LoadState'
import SiteFooter from './SiteFooter'
import SiteHeader from './SiteHeader'

function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        {/* Shown while a page's code downloads, on its first visit. */}
        <Suspense fallback={<Loading label="Loading page…" />}>
          <Outlet />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  )
}

export default Layout
