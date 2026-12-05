import type { ReactNode } from 'react'

function PageShell({ children }: { children: ReactNode }) {
  return <main>{children}</main>
}

export default PageShell
