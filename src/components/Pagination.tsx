import { Link } from 'react-router'
import { focusRing } from './styles'

const item = `inline-flex h-10 min-w-10 items-center justify-center rounded-md px-3 text-sm font-medium ${focusRing}`

function Pagination({
  page,
  totalPages,
  hrefFor,
}: {
  page: number
  totalPages: number
  hrefFor: (page: number) => string
}) {
  if (totalPages <= 1) return null
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)
  return (
    <nav aria-label="Pagination" className="mt-8 flex justify-center">
      <ul className="flex flex-wrap items-center gap-1">
        <li>
          {page > 1 ? (
            <Link to={hrefFor(page - 1)} className={`${item} hover:bg-white`}>
              Previous
            </Link>
          ) : (
            <span className={`${item} text-gray-400`} aria-hidden="true">
              Previous
            </span>
          )}
        </li>
        {pages.map((n) => (
          <li key={n}>
            <Link
              to={hrefFor(n)}
              aria-current={n === page ? 'page' : undefined}
              className={`${item} ${
                n === page ? 'bg-ink text-white' : 'hover:bg-white'
              }`}
            >
              {n}
            </Link>
          </li>
        ))}
        <li>
          {page < totalPages ? (
            <Link to={hrefFor(page + 1)} className={`${item} hover:bg-white`}>
              Next
            </Link>
          ) : (
            <span className={`${item} text-gray-400`} aria-hidden="true">
              Next
            </span>
          )}
        </li>
      </ul>
    </nav>
  )
}

export default Pagination
