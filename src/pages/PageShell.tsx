import type { ReactNode } from 'react'

function PageShell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen border-t-4 border-brand">
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-12 sm:px-8 sm:py-16 [&_h1]:text-3xl [&_h1]:font-bold">
        {children}
      </div>
    </main>
  )
}

export default PageShell
