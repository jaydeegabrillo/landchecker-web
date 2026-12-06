import { vi } from 'vitest'
import { handleBackend } from './fakeBackend'

export type Reply = {
  status?: number
  body?: unknown
  headers?: Record<string, string>
}
export type Call = {
  method: string
  path: string
  query: URLSearchParams
  body: unknown
  headers: Headers
}
type Route = Reply | ((call: Call) => Reply | Promise<Reply>)

/**
 * Stubs fetch with replies keyed by "METHOD /path", and records every call.
 * Listing and watchlist requests a test does not list go to the test backend
 * (fakeBackend.ts); any other unlisted route fails the request loudly, so no
 * test reaches the network.
 */
export function mockApi(routes: Record<string, Route>) {
  const calls: Call[] = []
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    const call: Call = {
      method: init?.method ?? 'GET',
      path: url.pathname,
      query: url.searchParams,
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
      headers: new Headers(init?.headers),
    }
    calls.push(call)
    const route = routes[`${call.method} ${call.path}`]
    const reply = route
      ? typeof route === 'function'
        ? await route(call)
        : route
      : handleBackend(call, url.searchParams)
    if (!reply) throw new Error(`Unmocked request: ${call.method} ${call.path}`)
    return new Response(
      reply.body === undefined ? null : JSON.stringify(reply.body),
      {
        status: reply.status ?? 200,
        headers: { 'Content-Type': 'application/json', ...reply.headers },
      },
    )
  })
  return { calls }
}

export const jane = {
  id: 7,
  name: 'Jane Doe',
  email: 'jane@example.com',
  created_at: '2026-12-01T09:00:00Z',
  updated_at: '2026-12-01T09:00:00Z',
}

/** A login reply for jane, valid for a day. */
export function loginReply(user = jane): Reply {
  return {
    body: {
      token: 'tok-123',
      token_type: 'Bearer',
      expires_at: new Date(Date.now() + 86_400_000).toISOString(),
      user,
    },
  }
}

export function errorReply(
  status: number,
  code: string,
  message: string,
  extra: {
    details?: Record<string, string[]>
    headers?: Record<string, string>
  } = {},
): Reply {
  return {
    status,
    body: {
      error: {
        code,
        message,
        ...(extra.details ? { details: extra.details } : {}),
      },
    },
    headers: extra.headers,
  }
}
