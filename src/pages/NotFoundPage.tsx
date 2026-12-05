import { Link } from 'react-router'
import { linkClass } from '../components/styles'

function NotFoundPage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-5xl font-bold text-brand-text">404</p>
      <h1 className="mt-3 text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-gray-700">
        The page or property you were looking for doesn&apos;t exist.
      </p>
      <p className="mt-6">
        <Link to="/" className={linkClass}>
          Back to Explore
        </Link>
      </p>
    </div>
  )
}

export default NotFoundPage
