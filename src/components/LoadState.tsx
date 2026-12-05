import { focusRing } from './styles'

export function Loading({ label }: { label: string }) {
  return (
    <p role="status" className="py-12 text-center text-gray-600">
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
      className="mx-auto my-8 max-w-md rounded-xl bg-white p-6 text-center shadow-sm"
    >
      <p className="mb-4">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className={`h-10 cursor-pointer rounded-md bg-brand px-5 font-semibold text-ink hover:brightness-95 ${focusRing}`}
      >
        Try again
      </button>
    </div>
  )
}
