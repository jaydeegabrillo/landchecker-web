// Shared Tailwind class strings, so focus and link styles stay consistent.
export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink'

export const linkClass = `rounded-sm text-brand-text underline underline-offset-2 hover:no-underline ${focusRing}`

export const primaryButton = `inline-flex h-11 cursor-pointer items-center justify-center rounded-md bg-brand px-5 font-semibold text-ink hover:brightness-95 disabled:cursor-wait disabled:opacity-70 ${focusRing}`

export const inputClass =
  'h-11 w-full rounded-md border border-gray-500 bg-white px-3 text-base focus:border-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink'
