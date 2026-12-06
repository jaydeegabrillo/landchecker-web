// Account endpoints of landchecker-api (see its Swagger page at /api-docs).
import { request } from './http'
import type { Session, User } from './types'

type LoginResponse = {
  token: string
  token_type: 'Bearer'
  expires_at: string
  user: User
}

/** Creates an account. It does not log in: call logIn next. */
export function signUp(name: string, email: string, password: string) {
  return request<User>('POST', '/users', {
    body: { user: { name, email, password } },
  })
}

export async function logIn(email: string, password: string): Promise<Session> {
  const r = await request<LoginResponse>('POST', '/login', {
    body: { email, password },
  })
  return { token: r.token, expiresAt: r.expires_at, user: r.user }
}

/** Revokes this token only. */
export function logOut(token: string) {
  return request<void>('DELETE', '/logout', { token })
}

export function getUser(token: string, id: number) {
  return request<User>('GET', `/users/${id}`, { token })
}

/** Send only the fields that change. A new password ends every session. */
export function updateUser(
  token: string,
  id: number,
  changes: { name?: string; email?: string; password?: string },
) {
  return request<User>('PATCH', `/users/${id}`, {
    token,
    body: { user: changes },
  })
}

export function deleteUser(token: string, id: number) {
  return request<void>('DELETE', `/users/${id}`, { token })
}
