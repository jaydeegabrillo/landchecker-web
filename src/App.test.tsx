import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { apiUrl } from './config'

describe('App', () => {
  it('shows the app name and the configured API URL', () => {
    render(<App />)
    expect(
      screen.getByRole('heading', { name: 'Landchecker' }),
    ).toBeInTheDocument()
    expect(screen.getByText(apiUrl)).toBeInTheDocument()
  })
  it('makes no network request when it renders', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    render(<App />)
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
