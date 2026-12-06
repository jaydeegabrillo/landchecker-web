import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, vi } from 'vitest'
import { forgetSavedResults } from '../explore/useInfiniteProperties'
import { resetBackend } from './fakeBackend'
import { FakeIntersectionObserver } from './fakeIntersectionObserver'
import { FakeWebSocket } from './fakeWebSocket'
import { mockApi } from './mockApi'

// Pages load their code on first visit (see lazyPage). Load it all up front,
// so tests see each page as soon as they render it.
// Imported here, not at the top, so a test file's vi.mock still applies to pages.
beforeAll(async () => {
  const { preloadPages } = await import('../pages')
  await preloadPages()
})

beforeEach(() => {
  vi.stubGlobal('WebSocket', FakeWebSocket)
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver)
  // Listing and watchlist requests answer from the test backend.
  mockApi({})
})

afterEach(() => {
  cleanup()
  resetBackend()
  forgetSavedResults()
  FakeWebSocket.reset()
  FakeIntersectionObserver.reset()
  localStorage.clear()
  window.history.replaceState({}, '', '/')
  vi.restoreAllMocks()
  vi.useRealTimers()
})
