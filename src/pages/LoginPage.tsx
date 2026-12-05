import type { FormEvent, MouseEvent } from 'react'
import { Link } from 'react-router'
import logoUrl from '../assets/landchecker-logo.svg'

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'
const inputClass =
  'h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-base focus:border-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink'

// Static display only: sign-in is not wired to the API yet.
// Remove noValidate and these handlers when real sign-in lands.
function blockSubmit(event: FormEvent<HTMLFormElement>) {
  event.preventDefault()
}

function blockLink(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault()
}

function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-16 shrink-0 items-center bg-ink px-4 sm:px-8">
        <Link
          to="/"
          className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          <img src={logoUrl} alt="Landchecker" className="h-7 w-auto" />
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-16">
        <form
          noValidate
          onSubmit={blockSubmit}
          className="w-full max-w-sm space-y-5 rounded-xl bg-white p-6 shadow-lg shadow-ink/10 sm:p-8"
        >
          <h1 className="text-2xl font-bold">Log in</h1>
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-sm font-medium">
              Email
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              className={inputClass}
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="block text-sm font-medium"
            >
              Password
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            className={`h-11 w-full cursor-pointer rounded-md bg-brand font-semibold text-ink hover:brightness-95 ${focusRing}`}
          >
            Log in
          </button>
          <p className="text-center text-sm">
            <a
              href="#"
              onClick={blockLink}
              className={`rounded-sm text-brand-text underline underline-offset-2 hover:no-underline ${focusRing}`}
            >
              Forgot password?
            </a>
          </p>
        </form>
      </main>
    </div>
  )
}

export default LoginPage
