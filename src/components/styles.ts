// Shared Tailwind class strings, so the look stays consistent across pages.
export const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'

export const linkClass = `rounded-sm font-medium text-brand-text underline underline-offset-4 decoration-brand/40 hover:decoration-brand ${focusRing}`

const pill = `inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-[15px] font-semibold whitespace-nowrap transition disabled:cursor-wait disabled:opacity-70 ${focusRing}`

/** Deep orange with white text (readable at small sizes). */
export const pillSolid = `${pill} bg-brand-text text-white hover:bg-[#b23a1b]`

export const pillOutline = `${pill} border-[1.5px] border-brand text-brand-text hover:bg-tint`

export const pillGhost = `${pill} border-[1.5px] border-ink/80 bg-white text-ink hover:bg-tint`

/** Kept for existing callers: the solid pill. */
export const primaryButton = pillSolid

export const cardClass =
  'rounded-[20px] border border-line bg-white shadow-[0_14px_40px_rgba(42,38,38,0.05)]'

export const inputClass = `h-12 w-full rounded-xl border border-[#cdbfba] bg-white px-4 text-base text-ink placeholder:text-[#a59d9a] focus:border-brand ${focusRing}`
