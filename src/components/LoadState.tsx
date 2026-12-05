import { cardClass, pillSolid } from './styles'

export function Loading({ label }: { label: string }) {
  return (
    <p role="status" className="py-16 text-center text-muted">
      {label}
    </p>
  )
}

export function ErrorMessage({
  message,
  onRetry,
}: {
  message: string
  onRetry: () => void
}) {
  return (
    <div
      role="alert"
      className={`${cardClass} mx-auto my-8 max-w-md p-8 text-center`}
    >
      <p className="mb-5 text-lg">{message}</p>
      <button type="button" onClick={onRetry} className={pillSolid}>
        Try again
      </button>
    </div>
  )
}
