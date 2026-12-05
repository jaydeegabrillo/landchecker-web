import { Link } from 'react-router'
import PageShell from './PageShell'

function NotFoundPage() {
  return (
    <PageShell>
      <h1>Page not found</h1>
      <p>
        <Link
          to="/"
          className="text-brand-text underline underline-offset-2 hover:no-underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Home
        </Link>
      </p>
    </PageShell>
  )
}

export default NotFoundPage
