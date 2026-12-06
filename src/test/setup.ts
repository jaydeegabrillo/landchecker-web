import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { resetBackend } from './fakeBackend'
import { FakeWebSocket } from './fakeWebSocket'
import { mockApi } from './mockApi'

beforeEach(() => {
  vi.stubGlobal('WebSocket', FakeWebSocket)
  // Listing and watchlist requests answer from the test backend.
  mockApi({})
})

afterEach(() => {
  cleanup()
  resetBackend()
  FakeWebSocket.reset()
  localStorage.clear()
  window.history.replaceState({}, '', '/')
  vi.restoreAllMocks()
  vi.useRealTimers()
})
