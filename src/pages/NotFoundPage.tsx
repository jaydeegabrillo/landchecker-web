import { Link } from 'react-router'
import PageShell from './PageShell'

function NotFoundPage() {
  return (
    <PageShell>
      <h1>Page not found</h1>
      <p>
        <Link to="/">Home</Link>
      </p>
    </PageShell>
  )
}

export default NotFoundPage
