import { useState, type FormEvent, type MouseEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { errorMessage } from '../auth/messages'
import {
  AuthCard,
  EMAIL_PATTERN,
  FormAlert,
  FormNotice,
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

/** Where to go after logging in: back to the page that sent the person here. */
export type LoginState = { from?: string; notice?: string } | null

function LoginPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const state = useLocation().state as LoginState
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const found = validate(email, password)
    setErrors(found)
    setFormError(null)
    if (found.email || found.password) return
    setSubmitting(true)
    try {
      await auth.logIn(email.trim(), password)
      navigate(state?.from ?? '/', { replace: true })
    } catch (err) {
      setFormError(errorMessage(err))
      setSubmitting(false)
    }
  }

  // Already logged in (but not mid-submit, which navigates on its own).
  if (auth.user && !submitting) return <Navigate to="/account" replace />

  return (
    <AuthCard>
      <form noValidate onSubmit={onSubmit} className="space-y-5">
        <h1 className="text-3xl font-bold tracking-tight">Log in</h1>
        {formError && <FormAlert message={formError} />}
        {!formError && state?.notice && <FormNotice message={state.notice} />}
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
