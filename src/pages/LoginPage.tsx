import { useState, type FormEvent, type MouseEvent } from 'react'
import { Link } from 'react-router'
import { ApiError, login, type User } from '../api'
import {
  AuthCard,
  EMAIL_PATTERN,
  FormAlert,
  TextField,
} from '../components/AuthCard'
import { linkClass, primaryButton } from '../components/styles'

type Errors = { email?: string; password?: string }

function validate(email: string, password: string): Errors {
  const errors: Errors = {}
  if (!email.trim()) errors.email = 'Enter your email'
  else if (!EMAIL_PATTERN.test(email.trim()))
    errors.email = 'Enter a valid email address'
  if (!password) errors.password = 'Enter your password'
  return errors
}

// No backend for password reset yet, so this link does nothing on purpose.
function blockLink(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault()
}

function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [user, setUser] = useState<User | null>(null)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const found = validate(email, password)
    setErrors(found)
    setFormError(null)
    if (found.email || found.password) return
    setSubmitting(true)
    try {
      setUser(await login(email.trim(), password))
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : 'Something went wrong. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (user) {
    return (
      <AuthCard>
        <h1 className="text-3xl font-bold tracking-tight">
          You&apos;re logged in
        </h1>
        <p className="mt-3 text-muted">
          Welcome back, {user.name}. This is a preview: sign-in isn&apos;t
          connected to the server yet.
        </p>
        <p className="mt-6">
          <Link to="/" className={`${primaryButton} w-full`}>
            Browse properties
          </Link>
        </p>
      </AuthCard>
    )
  }

  return (
    <AuthCard>
      <form noValidate onSubmit={onSubmit} className="space-y-5">
        <h1 className="text-3xl font-bold tracking-tight">Log in</h1>
        {formError && <FormAlert message={formError} />}
        <TextField
          id="login-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          error={errors.email}
          onChange={setEmail}
        />
        <TextField
          id="login-password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          error={errors.password}
          onChange={setPassword}
        />
        <button
          type="submit"
          disabled={submitting}
          className={`${primaryButton} w-full`}
        >
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
        <p className="text-center text-sm">
          <a href="#" onClick={blockLink} className={linkClass}>
            Forgot password?
          </a>
        </p>
        <p className="border-t border-line pt-4 text-center text-sm text-muted">
          No account?{' '}
          <Link to="/register" className={linkClass}>
            Register
          </Link>
        </p>
      </form>
    </AuthCard>
  )
}

export default LoginPage
