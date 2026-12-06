import type { Session } from '../api'
import { jane, mockApi } from './mockApi'

/** Stores a logged-in session for jane, as if from an earlier visit. */
export function seedSession(overrides: Partial<Session> = {}): Session {
  const session: Session = {
    token: 'tok-123',
    expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    user: jane,
    ...overrides,
  }
  localStorage.setItem('landchecker.session', JSON.stringify(session))
  return session
}

/**
 * Jane is logged in from an earlier visit, and the API confirms her session.
 * Call before any other mockApi in the test (a later call replaces this one).
 */
export function logInAsJane(): Session {
  const session = seedSession()
  mockApi({ 'GET /users/7': { body: jane } })
  return session
}

/** A promise the test resolves by hand, to hold a request in flight. */
export function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}
