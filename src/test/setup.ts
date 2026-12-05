import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { configureFakeApi, resetFakeApi } from '../api/fakeApi'

beforeEach(() => {
  configureFakeApi({ delayMs: 0, scheduledUpdates: [] })
})

afterEach(() => {
  cleanup()
  resetFakeApi()
  window.history.replaceState({}, '', '/')
  vi.restoreAllMocks()
  vi.useRealTimers()
})
