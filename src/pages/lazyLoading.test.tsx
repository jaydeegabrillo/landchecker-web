import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

describe('page code splitting', () => {
  it("loads a page's code the first time it is visited", async () => {
    // A fresh copy of the app, whose pages have not been loaded yet.
    vi.resetModules()
    const { renderAt } = await import('../test/renderApp')
    renderAt('/properties')
    // The header is there at once; the page shows a loading message first.
    expect(screen.getByRole('link', { name: /^Watchlist/ })).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent('Loading page…')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'All properties' }),
    ).toBeInTheDocument()
  })
})
