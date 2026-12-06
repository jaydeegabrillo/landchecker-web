import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  ApiError,
  deleteUser,
  getUser,
  logIn as apiLogIn,
  logOut as apiLogOut,
  signUp,
  updateUser,
  type Session,
  type User,
} from '../api'
import { connectCable } from './cable'

export const SESSION_KEY = 'landchecker.session'
// setTimeout can't wait longer than this (about 24.8 days).
const MAX_TIMEOUT = 2_147_483_647

function readSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null')
    if (
      typeof s?.token !== 'string' ||
      typeof s?.user?.id !== 'number' ||
      !(Date.parse(s.expiresAt) > Date.now())
    )
      return null
    return s as Session
  } catch {
    return null
  }
}

function isUnauthorized(err: unknown) {
  return err instanceof ApiError && err.status === 401
}

type AccountChanges = { name?: string; email?: string; password?: string }

interface AuthValue {
  user: User | null
  token: string | null
  /** Runs a call with the token; a 401 ends the session. Rejects when logged out. */
  authed<T>(call: (token: string) => Promise<T>): Promise<T>
  /** Listens to UserChannel messages; returns a function that stops. */
  onUserMessage(listener: (message: unknown) => void): () => void
  logIn(email: string, password: string): Promise<void>
  /** Signs up, then logs in. "created" means the account exists but login failed. */
  register(
    name: string,
    email: string,
    password: string,
  ): Promise<'logged_in' | 'created'>
  logOut(): Promise<void>
  /** "signed_out" when a new password ended every session. */
  updateAccount(changes: AccountChanges): Promise<'updated' | 'signed_out'>
  deleteAccount(): Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

/**
 * The logged-in session, kept in localStorage for the token's lifetime. It is
 * checked with the API on load, dropped on any 401 or when it expires, and
 * ended live when the server closes the websocket for good (logout elsewhere,
 * a new password, a deleted account).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(readSession)
  const token = session?.token
  const expiresAt = session?.expiresAt

  const clear = useCallback(() => setSession(null), [])

  useEffect(() => {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    else localStorage.removeItem(SESSION_KEY)
  }, [session])

  // Another tab logged in or out.
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key === SESSION_KEY) setSession(readSession())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // A session restored from an earlier visit may have been revoked since:
  // check it once on load and refresh the name and email. A fresh login
  // needs no check.
  const [restored] = useState(() => session)
  useEffect(() => {
    if (!restored) return
    const { token: t, user } = restored
    let active = true
    getUser(t, user.id).then(
      (fresh) =>
        active &&
        setSession((s) => (s && s.token === t ? { ...s, user: fresh } : s)),
      (err) => active && isUnauthorized(err) && clear(),
    )
    return () => {
      active = false
    }
  }, [restored, clear])

  useEffect(() => {
    if (!expiresAt) return
    const wait = Math.min(Date.parse(expiresAt) - Date.now(), MAX_TIMEOUT)
    const timer = setTimeout(clear, Math.max(wait, 0))
    return () => clearTimeout(timer)
  }, [expiresAt, clear])

  // UserChannel messages (watchlist changes made in other tabs and devices).
  const userListeners = useRef(new Set<(message: unknown) => void>())
  const onUserMessage = useCallback((listener: (message: unknown) => void) => {
    userListeners.current.add(listener)
    return () => {
      userListeners.current.delete(listener)
    }
  }, [])

  useEffect(() => {
    if (!token) return
    return connectCable({
      token,
      channels: {
        UserChannel: (m) => userListeners.current.forEach((l) => l(m)),
      },
      onSignedOut: clear,
    })
  }, [token, clear])

  // Runs an authenticated call; a 401 means the session is over.
  const authed = useCallback(
    async <T,>(call: (s: Session) => Promise<T>): Promise<T> => {
      if (!session) throw new ApiError('unauthenticated', 'Please log in.')
      try {
        return await call(session)
      } catch (err) {
        if (isUnauthorized(err)) clear()
        throw err
      }
    },
    [session, clear],
  )

  const value = useMemo<AuthValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      authed: (call) => authed((s) => call(s.token)),
      onUserMessage,
      async logIn(email, password) {
        setSession(await apiLogIn(email, password))
      },
      async register(name, email, password) {
        await signUp(name, email, password)
        try {
          setSession(await apiLogIn(email, password))
          return 'logged_in'
        } catch {
          return 'created'
        }
      },
      async logOut() {
        const t = session?.token
        clear()
        if (t) await apiLogOut(t).catch(() => {})
      },
      async updateAccount(changes) {
        const user = await authed((s) =>
          updateUser(s.token, s.user.id, changes),
        )
        if (changes.password) {
          clear()
          return 'signed_out'
        }
        setSession((s) => (s ? { ...s, user } : s))
        return 'updated'
      },
      async deleteAccount() {
        await authed((s) => deleteUser(s.token, s.user.id))
        clear()
      },
    }),
    [session, clear, authed, onUserMessage],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
