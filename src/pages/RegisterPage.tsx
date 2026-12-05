import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ApiError, register, type User } from '../api'
import {
  AuthCard,
  EMAIL_PATTERN,
  FormAlert,
  TextField,
} from '../components/AuthCard'
import { linkClass, primaryButton } from '../components/styles'

type Field = 'name' | 'email' | 'password' | 'confirm'
type Errors = Partial<Record<Field, string>>

const fieldLabel: Record<string, string> = {
  name: 'Name',
  email: 'Email',
  password: 'Password',
}

function validate(v: Record<Field, string>): Errors {
  const errors: Errors = {}
  if (!v.name.trim()) errors.name = 'Enter your name'
  else if (v.name.trim().length > 100)
    errors.name = 'Name must be 100 characters or fewer'
  if (!v.email.trim()) errors.email = 'Enter your email'
  else if (!EMAIL_PATTERN.test(v.email.trim()))
    errors.email = 'Enter a valid email address'
  if (!v.password) errors.password = 'Enter a password'
  else if (v.password.length < 8)
    errors.password = 'Password must be at least 8 characters'
  if (v.password && v.confirm !== v.password)
    errors.confirm = 'Passwords do not match'
  return errors
}

/** Turns the API's per-field messages into "Email has already been taken". */
function fieldErrorsFrom(err: ApiError): Errors {
  const errors: Errors = {}
  for (const [key, messages] of Object.entries(err.details)) {
    if (key in fieldLabel && messages.length > 0) {
      errors[key as Field] = `${fieldLabel[key]} ${messages[0]}`
    }
  }
  return errors
}

function RegisterPage() {
  const [values, setValues] = useState<Record<Field, string>>({
    name: '',
    email: '',
    password: '',
    confirm: '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [user, setUser] = useState<User | null>(null)

  const set = (field: Field) => (value: string) =>
    setValues((v) => ({ ...v, [field]: value }))

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const found = validate(values)
    setErrors(found)
    setFormError(null)
    if (Object.keys(found).length > 0) return
    setSubmitting(true)
    try {
      setUser(
        await register(
          values.name.trim(),
          values.email.trim(),
          values.password,
        ),
      )
    } catch (err) {
      const fieldErrors = err instanceof ApiError ? fieldErrorsFrom(err) : {}
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors)
      else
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
        <h1 className="text-2xl font-bold">Account created</h1>
        <p className="mt-3 text-gray-700">
          Thanks, {user.name}. This is a preview: accounts aren&apos;t saved to
          the server yet.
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
        <h1 className="text-2xl font-bold">Create an account</h1>
        {formError && <FormAlert message={formError} />}
        <TextField
          id="register-name"
          label="Name"
          autoComplete="name"
          value={values.name}
          error={errors.name}
          onChange={set('name')}
        />
        <TextField
          id="register-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          error={errors.email}
          onChange={set('email')}
        />
        <TextField
          id="register-password"
          label="Password"
          type="password"
          autoComplete="new-password"
          value={values.password}
          error={errors.password}
          onChange={set('password')}
        />
        <TextField
          id="register-confirm"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={values.confirm}
          error={errors.confirm}
          onChange={set('confirm')}
        />
        <button
          type="submit"
          disabled={submitting}
          className={`${primaryButton} w-full`}
        >
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
        <p className="border-t border-gray-200 pt-4 text-center text-sm text-gray-700">
          Have an account?{' '}
          <Link to="/login" className={linkClass}>
            Log in
          </Link>
        </p>
      </form>
    </AuthCard>
  )
}

export default RegisterPage
