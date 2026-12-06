import { describe, expect, it, vi } from 'vitest'
import { errorReply, jane, loginReply, mockApi } from '../test/mockApi'
import {
  deleteUser,
  getUser,
  logIn,
  logOut,
  signUp,
  updateUser,
} from './authApi'
import { ApiError } from './types'

describe('authApi', () => {
  it('signs up with the user wrapper and returns the user', async () => {
    const { calls } = mockApi({ 'POST /users': { status: 201, body: jane } })
    expect(await signUp('Jane Doe', 'jane@example.com', 'secret123')).toEqual(
      jane,
    )
    expect(calls[0].body).toEqual({
      user: {
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'secret123',
      },
    })
    expect(calls[0].headers.get('Content-Type')).toBe('application/json')
    expect(calls[0].headers.get('Authorization')).toBeNull()
  })

  it('logs in and returns the session', async () => {
    const { calls } = mockApi({ 'POST /login': loginReply() })
    const session = await logIn('jane@example.com', 'secret123')
    expect(session.token).toBe('tok-123')
    expect(session.user).toEqual(jane)
    expect(typeof session.expiresAt).toBe('string')
    expect(calls[0].body).toEqual({
      email: 'jane@example.com',
      password: 'secret123',
    })
  })

  it('sends the bearer token on account calls', async () => {
    const { calls } = mockApi({
      'GET /users/7': { body: jane },
      'PATCH /users/7': { body: { ...jane, name: 'Janet' } },
      'DELETE /users/7': { status: 204 },
      'DELETE /logout': { status: 204 },
    })
    await getUser('tok', 7)
    expect((await updateUser('tok', 7, { name: 'Janet' })).name).toBe('Janet')
    await deleteUser('tok', 7)
    await logOut('tok')
    expect(calls.map((c) => c.headers.get('Authorization'))).toEqual(
      Array(4).fill('Bearer tok'),
    )
    expect(calls[1].body).toEqual({ user: { name: 'Janet' } })
  })

  it('turns the error envelope into an ApiError with status and details', async () => {
    mockApi({
      'POST /users': errorReply(422, 'validation_failed', 'Validation failed', {
        details: { email: ['has already been taken'] },
      }),
    })
    const err = await signUp('J', 'jane@example.com', 'secret123').catch(
      (e) => e,
    )
    expect(err).toBeInstanceOf(ApiError)
    expect(err.status).toBe(422)
    expect(err.code).toBe('validation_failed')
    expect(err.details).toEqual({ email: ['has already been taken'] })
  })

  it('reads Retry-After on a 429', async () => {
    mockApi({
      'POST /login': errorReply(429, 'rate_limited', 'Too many requests.', {
        headers: { 'Retry-After': '180' },
      }),
    })
    const err = await logIn('a@b.co', 'x').catch((e) => e)
    expect(err.code).toBe('rate_limited')
    expect(err.retryAfter).toBe(180)
  })

  it('reports an unreachable server as a network error', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(
      new TypeError('fetch failed'),
    )
    const err = await logIn('a@b.co', 'x').catch((e) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err.code).toBe('network')
    expect(err.message).toBe(
      "Can't reach the server. Check your connection and try again.",
    )
  })

  it('copes with an error reply that is not JSON', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<html>Bad gateway</html>', { status: 502 }),
    )
    const err = await logIn('a@b.co', 'x').catch((e) => e)
    expect(err.status).toBe(502)
    expect(err.message).toBe('Something went wrong. Please try again.')
  })
})
