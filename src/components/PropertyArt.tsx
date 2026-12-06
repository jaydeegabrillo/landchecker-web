import type { PropertyType } from '../api'

/** Line drawings per property type, standing in for photos (viewBox 0 0 120 90). */
const drawings: Record<PropertyType, React.ReactNode> = {
  house: (
    <>
      <path d="M10 45 60 10l50 35" />
      <path d="M22 37v45h76V37" />
      <rect x="50" y="56" width="20" height="26" />
      <rect x="30" y="48" width="12" height="12" />
      <rect x="78" y="48" width="12" height="12" />
    </>
  ),
  apartment: (
    <>
      <rect x="34" y="8" width="52" height="76" rx="2" />
      <path d="M44 20h8M68 20h8M44 34h8M68 34h8M44 48h8M68 48h8" />
      <rect x="54" y="64" width="12" height="20" />
    </>
  ),
  townhouse: (
    <>
      <path d="M14 40 36 22l22 18M58 40l22-18 22 18" />
      <path d="M20 35v47h76V35" />
      <path d="M58 40v42" />
      <rect x="30" y="58" width="12" height="24" />
      <rect x="74" y="58" width="12" height="24" />
    </>
  ),
  unit: (
    <>
      <rect x="24" y="24" width="72" height="58" rx="2" />
      <path d="M24 44h72" />
      <rect x="34" y="52" width="14" height="12" />
      <rect x="72" y="52" width="14" height="12" />
      <rect x="53" y="60" width="14" height="22" />
    </>
  ),
  land: (
    <>
      <path strokeDasharray="6 5" d="M14 70 40 26l66 10-10 40z" />
      <path d="M60 40V18l14 6-14 6" />
    </>
  ),
}

/** Decorative placeholder art for a property type, drawn in brand orange. */
function PropertyArt({
  type,
  className = '',
}: {
  type: PropertyType
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 120 90"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="#ff5e38"
      strokeWidth="3"
      strokeLinejoin="round"
      strokeLinecap="round"
      className={className}
    >
      {drawings[type]}
    </svg>
  )
}

export default PropertyArt
