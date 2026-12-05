import { Link } from 'react-router'
import { apiUrl } from '../config'
import PageShell from './PageShell'

function HomePage() {
  return (
    <PageShell>
      <h1>Landchecker</h1>
      <p>
        API: <code>{apiUrl}</code>
      </p>
      <p>
        <Link
          to="/login"
          className="text-brand-text underline underline-offset-2 hover:no-underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          Log in
        </Link>
      </p>
    </PageShell>
  )
}

export default HomePage
