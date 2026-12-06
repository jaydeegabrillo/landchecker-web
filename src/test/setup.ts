import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { configureFakeApi, resetFakeApi } from '../api/fakeApi'
import { FakeWebSocket } from './fakeWebSocket'

beforeEach(() => {
  configureFakeApi({ delayMs: 0, scheduledUpdates: [] })
  vi.stubGlobal('WebSocket', FakeWebSocket)
})

afterEach(() => {
  cleanup()
  resetFakeApi()
  FakeWebSocket.reset()
  localStorage.clear()
  window.history.replaceState({}, '', '/')
  vi.restoreAllMocks()
  vi.useRealTimers()
})
