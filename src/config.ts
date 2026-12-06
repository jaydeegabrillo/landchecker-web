export const DEFAULT_API_URL = 'http://localhost:3000'

export function normalizeApiUrl(raw: string | undefined): string {
  const cleaned = raw?.trim().replace(/\/+$/, '')
  return cleaned ? cleaned : DEFAULT_API_URL
}

export const apiUrl = normalizeApiUrl(import.meta.env.VITE_API_URL)
