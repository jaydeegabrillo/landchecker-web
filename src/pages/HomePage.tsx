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
        <Link to="/login">Log in</Link>
      </p>
    </PageShell>
  )
}

export default HomePage
