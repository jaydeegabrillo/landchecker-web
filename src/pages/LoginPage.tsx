import { Link } from 'react-router'
import PageShell from './PageShell'

function LoginPage() {
  return (
    <PageShell>
      <h1>Log in</h1>
      <p>
        <Link to="/">Home</Link>
      </p>
    </PageShell>
  )
}

export default LoginPage
