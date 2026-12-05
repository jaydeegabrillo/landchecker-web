import { Link } from 'react-router'
import { pillOutline } from '../components/styles'

function NotFoundPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-linear-to-b from-tint to-white px-4 py-20 text-center">
      <p className="text-8xl leading-none font-bold tracking-tight text-brand-text sm:text-[140px]">
        404
      </p>
      <h1 className="mt-4 text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-3 max-w-md text-lg text-muted">
        The page or property you were looking for doesn&apos;t exist.
      </p>
      <p className="mt-8">
        <Link to="/" className={pillOutline}>
          Back to Explore
        </Link>
      </p>
    </div>
  )
}

export default NotFoundPage
