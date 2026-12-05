import { render } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import App from '../App'

// eslint-disable-next-line react-refresh/only-export-components
function LocationProbe() {
  const location = useLocation()
  return <div data-testid="location">{location.pathname + location.search}</div>
}

/** Renders the whole app at a path, with a probe showing the router location. */
export function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
      <LocationProbe />
    </MemoryRouter>,
  )
}
