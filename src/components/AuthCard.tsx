import type { ReactNode } from 'react'
import { inputClass } from './styles'

/** The layout C card: white, centred on a soft orange band. */
export function AuthCard({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 items-center justify-center bg-linear-to-b from-tint to-white px-4 py-12 sm:py-20">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-6 shadow-[0_20px_50px_rgba(255,94,56,0.12)] sm:p-9">
        {children}
      </div>
    </div>
  )
}

export function TextField({
  id,
  label,
  type = 'text',
  autoComplete,
  value,
  error,
  onChange,
}: {
  id: string
  label: string
  type?: 'text' | 'email' | 'password'
  autoComplete: string
  value: string
  error?: string
  onChange: (value: string) => void
}) {
  const errorId = `${id}-error`
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={`${inputClass} ${error ? 'border-brand-text' : ''}`}
      />
      {error && (
        <p id={errorId} className="text-sm text-brand-text">
          {error}
        </p>
      )}
    </div>
  )
}

export function FormAlert({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-brand-text bg-tint px-4 py-3 text-sm font-medium text-brand-text"
    >
      {message}
    </p>
  )
}

/** A calm message, such as "Password changed. Log in with your new password." */
export function FormNotice({ message }: { message: string }) {
  return (
    <p
      role="status"
      className="rounded-xl border border-line bg-tint px-4 py-3 text-sm font-medium text-ink"
    >
      {message}
    </p>
  )
}

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
