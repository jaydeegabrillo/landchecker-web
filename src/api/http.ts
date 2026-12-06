import { apiUrl } from '../config'
import { ApiError } from './types'

export const NETWORK_MESSAGE =
  "Can't reach the server. Check your connection and try again."
const GENERIC_MESSAGE = 'Something went wrong. Please try again.'

/**
 * Calls the Rails API. Any non-2xx reply becomes an ApiError built from the
 * { error: { code, message, details } } envelope; a failed fetch becomes the
 * code "network".
 */
export async function request<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  opts: { body?: unknown; token?: string } = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`

  let res: Response
  try {
    res = await fetch(apiUrl + path, {
      method,
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    })
  } catch {
    throw new ApiError('network', NETWORK_MESSAGE)
  }

  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => null)
  if (res.ok) return data as T

  const envelope = data?.error
  const err = new ApiError(
    typeof envelope?.code === 'string' ? envelope.code : 'http_error',
    typeof envelope?.message === 'string' ? envelope.message : GENERIC_MESSAGE,
    envelope?.details ?? {},
  )
  err.status = res.status
  const retryAfter = Number(res.headers.get('Retry-After'))
  if (retryAfter > 0) err.retryAfter = retryAfter
  throw err
}
