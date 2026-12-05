import { Link } from 'react-router'
import { focusRing } from './styles'

const item = `inline-flex size-[42px] items-center justify-center rounded-full border text-[15px] font-medium transition ${focusRing}`
const idle = `${item} border-line bg-white text-ink hover:border-brand hover:text-brand-text`
const off = `${item} border-line bg-white text-xl text-[#cdbfba]`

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
    <nav aria-label="Pagination" className="mt-10 flex justify-center">
      <ul className="flex flex-wrap items-center gap-1.5">
        <li>
          {page > 1 ? (
            <Link to={hrefFor(page - 1)} aria-label="Previous" className={idle}>
              <span aria-hidden="true" className="text-xl leading-none">
                ‹
              </span>
            </Link>
          ) : (
            <span className={off} aria-hidden="true">
              ‹
            </span>
          )}
        </li>
        {pages.map((n) => (
          <li key={n}>
            <Link
              to={hrefFor(n)}
              aria-current={n === page ? 'page' : undefined}
              className={
                n === page
                  ? `${item} border-brand-text bg-brand-text text-white`
                  : idle
              }
            >
              {n}
            </Link>
          </li>
        ))}
        <li>
          {page < totalPages ? (
            <Link to={hrefFor(page + 1)} aria-label="Next" className={idle}>
              <span aria-hidden="true" className="text-xl leading-none">
                ›
              </span>
            </Link>
          ) : (
            <span className={off} aria-hidden="true">
              ›
            </span>
          )}
        </li>
      </ul>
    </nav>
  )
}

export default Pagination
