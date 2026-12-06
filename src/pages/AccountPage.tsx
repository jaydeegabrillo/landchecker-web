import { useId, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import type { User } from '../api'
import { useAuth } from '../auth/AuthContext'
import { errorMessage, fieldErrors } from '../auth/messages'
import { EMAIL_PATTERN, FormAlert, TextField } from '../components/AuthCard'
import { cardClass, pillOutline, pillSolid } from '../components/styles'

const section = `${cardClass} space-y-5 p-6 sm:p-8`
const sectionTitle = 'text-xl font-semibold'

function DetailsForm({ user }: { user: User }) {
  const auth = useAuth()
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const found: typeof errors = {}
    if (!name.trim()) found.name = 'Enter your name'
    else if (name.trim().length > 100)
      found.name = 'Name must be 100 characters or fewer'
    if (!email.trim()) found.email = 'Enter your email'
    else if (!EMAIL_PATTERN.test(email.trim()))
      found.email = 'Enter a valid email address'
    setErrors(found)
    setFormError(null)
    setSaved(false)
    if (found.name || found.email) return

    const changes: { name?: string; email?: string } = {}
    if (name.trim() !== user.name) changes.name = name.trim()
    if (email.trim() !== user.email) changes.email = email.trim()
    if (Object.keys(changes).length === 0) {
      setSaved(true)
      return
    }
    setSaving(true)
    try {
      await auth.updateAccount(changes)
      setSaved(true)
    } catch (err) {
      const fields = fieldErrors(err, { name: 'Name', email: 'Email' })
      if (Object.keys(fields).length > 0) setErrors(fields)
      else setFormError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form noValidate onSubmit={onSubmit} className={section}>
      <h2 className={sectionTitle}>Your details</h2>
      {formError && <FormAlert message={formError} />}
      <TextField
        id="account-name"
        label="Name"
        autoComplete="name"
        value={name}
        error={errors.name}
        onChange={setName}
      />
      <TextField
        id="account-email"
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        error={errors.email}
        onChange={setEmail}
      />
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={saving} className={pillSolid}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        <p role="status" className="text-sm font-medium text-brand-text">
          {saved ? 'Saved' : ''}
        </p>
      </div>
    </form>
  )
}

function PasswordForm({
  onLeaving,
}: {
  onLeaving: (leaving: boolean) => void
}) {
  const auth = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>(
    {},
  )
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const found: typeof errors = {}
    if (!password) found.password = 'Enter a new password'
    else if (password.length < 8)
      found.password = 'Password must be at least 8 characters'
    else if (password.length > 72)
      found.password = 'Password must be 72 characters or fewer'
    if (password && confirm !== password)
      found.confirm = 'Passwords do not match'
    setErrors(found)
    setFormError(null)
    if (found.password || found.confirm) return
    setSaving(true)
    onLeaving(true)
    try {
      await auth.updateAccount({ password })
      navigate('/login', {
        replace: true,
        state: { notice: 'Password changed. Log in with your new password.' },
      })
    } catch (err) {
      onLeaving(false)
      const fields = fieldErrors(err, { password: 'Password' })
      if (Object.keys(fields).length > 0) setErrors(fields)
      else setFormError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <form noValidate onSubmit={onSubmit} className={section}>
      <div>
        <h2 className={sectionTitle}>Password</h2>
        <p className="mt-1 text-sm text-muted">
          Changing it logs you out everywhere, including here.
        </p>
      </div>
      {formError && <FormAlert message={formError} />}
      <TextField
        id="account-password"
        label="New password"
        type="password"
        autoComplete="new-password"
        value={password}
        error={errors.password}
        onChange={setPassword}
      />
      <TextField
        id="account-confirm"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        value={confirm}
        error={errors.confirm}
        onChange={setConfirm}
      />
      <button type="submit" disabled={saving} className={pillSolid}>
        {saving ? 'Changing password…' : 'Change password'}
      </button>
    </form>
  )
}

function DeleteAccount({
  onLeaving,
}: {
  onLeaving: (leaving: boolean) => void
}) {
  const auth = useAuth()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const titleId = useId()

  async function onDelete() {
    setDeleting(true)
    setError(null)
    onLeaving(true)
    try {
      await auth.deleteAccount()
      navigate('/', { replace: true })
    } catch (err) {
      onLeaving(false)
      setError(errorMessage(err))
      setDeleting(false)
    }
  }

  return (
    <section className={section}>
      <div>
        <h2 className={sectionTitle}>Delete account</h2>
        <p className="mt-1 text-sm text-muted">
          Removes your account and logs you out.
        </p>
      </div>
      {error && <FormAlert message={error} />}
      {confirming ? (
        <div
          role="alertdialog"
          aria-labelledby={titleId}
          className="space-y-4 rounded-xl border border-brand-text bg-tint p-4"
        >
          <p id={titleId} className="font-semibold text-brand-text">
            Delete your account? This can&apos;t be undone.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={deleting}
              onClick={onDelete}
              className={pillSolid}
            >
              {deleting ? 'Deleting…' : 'Yes, delete my account'}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={() => setConfirming(false)}
              className={`${pillOutline} bg-white`}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className={pillOutline}
        >
          Delete account
        </button>
      )}
    </section>
  )
}

/** The logged-in person's account: details, password, log out, delete. */
function AccountPage() {
  const auth = useAuth()
  const navigate = useNavigate()
  // Set while an action ends the session on purpose, so the page doesn't
  // bounce to /login before it navigates where that action goes.
  const [leaving, setLeaving] = useState(false)

  if (!auth.user) {
    if (leaving) return null
    return <Navigate to="/login" replace state={{ from: '/account' }} />
  }
  const user = auth.user

  function logOut() {
    setLeaving(true)
    navigate('/', { replace: true })
    void auth.logOut()
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Your account
          </h1>
          <p className="mt-2 text-muted">Logged in as {user.email}</p>
        </div>
        <button type="button" onClick={logOut} className={pillOutline}>
          Log out
        </button>
      </div>
      <div className="mt-8 space-y-6">
        <DetailsForm user={user} />
        <PasswordForm onLeaving={setLeaving} />
        <DeleteAccount onLeaving={setLeaving} />
      </div>
    </div>
  )
}

export default AccountPage
