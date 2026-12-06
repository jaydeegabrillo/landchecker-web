import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../auth/AuthContext'
import { errorMessage, fieldErrors } from '../auth/messages'
import {
  AuthCard,
  EMAIL_PATTERN,
  FormAlert,
  TextField,
} from '../components/AuthCard'
import { linkClass, primaryButton } from '../components/styles'

type Field = 'name' | 'email' | 'password' | 'confirm'
type Errors = Partial<Record<Field, string>>

const fieldLabel: Partial<Record<Field, string>> = {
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

function RegisterPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState<Record<Field, string>>({
    name: '',
    email: '',
    password: '',
    confirm: '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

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
      const result = await auth.register(
        values.name.trim(),
        values.email.trim(),
        values.password,
      )
      if (result === 'logged_in') navigate('/', { replace: true })
      else
        navigate('/login', {
          replace: true,
          state: { notice: 'Account created. Log in to continue.' },
        })
    } catch (err) {
      const found = fieldErrors(err, fieldLabel)
      if (Object.keys(found).length > 0) setErrors(found)
      else setFormError(errorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <AuthCard>
      <form noValidate onSubmit={onSubmit} className="space-y-5">
        <h1 className="text-3xl font-bold tracking-tight">Create an account</h1>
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
        <p className="border-t border-line pt-4 text-center text-sm text-muted">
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
