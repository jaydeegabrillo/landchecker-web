import { ApiError } from '../api'

const GENERIC = 'Something went wrong. Please try again.'

function wait(seconds: number): string {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? '' : 's'}`
  const minutes = Math.ceil(seconds / 60)
  return `${minutes} minute${minutes === 1 ? '' : 's'}`
}

/** The sentence to show for a failed account request. */
export function errorMessage(err: unknown): string {
  if (!(err instanceof ApiError)) return GENERIC
  if (err.code === 'rate_limited')
    return err.retryAfter
      ? `Too many attempts. Try again in ${wait(err.retryAfter)}.`
      : 'Too many attempts. Try again later.'
  return err.message || GENERIC
}

/** Turns the API's per-field messages into "Email has already been taken". */
export function fieldErrors<F extends string>(
  err: unknown,
  labels: Partial<Record<F, string>>,
): Partial<Record<F, string>> {
  const errors: Partial<Record<F, string>> = {}
  if (!(err instanceof ApiError)) return errors
  for (const [key, messages] of Object.entries(err.details)) {
    const label = labels[key as F]
    if (label && messages.length > 0)
      errors[key as F] = `${label} ${messages[0]}`
  }
  return errors
}
