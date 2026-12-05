import { describe, expect, it } from 'vitest'
import { DEFAULT_API_URL, normalizeApiUrl } from './config'

describe('normalizeApiUrl', () => {
  it('uses the default when unset', () => {
    expect(normalizeApiUrl(undefined)).toBe('http://localhost:3000')
    expect(DEFAULT_API_URL).toBe('http://localhost:3000')
  })
  it('uses the default when empty or whitespace-only', () => {
    expect(normalizeApiUrl('')).toBe(DEFAULT_API_URL)
    expect(normalizeApiUrl('   ')).toBe(DEFAULT_API_URL)
  })
  it('keeps a valid URL unchanged', () => {
    expect(normalizeApiUrl('https://api.example.test')).toBe(
      'https://api.example.test',
    )
  })
  it('trims surrounding whitespace', () => {
    expect(normalizeApiUrl('  http://x.test  ')).toBe('http://x.test')
  })
  it('strips trailing slashes', () => {
    expect(normalizeApiUrl('http://localhost:3000/')).toBe(
      'http://localhost:3000',
    )
    expect(normalizeApiUrl('http://x.test/api///')).toBe('http://x.test/api')
  })
})
