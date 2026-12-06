import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { FakeWebSocket } from '../test/fakeWebSocket'
import { errorReply, jane, mockApi } from '../test/mockApi'
import { renderAt } from '../test/renderApp'
import { seedSession } from '../test/session'

function location() {
  return screen.getByTestId('location').textContent
}

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

async function openAccount(routes: Parameters<typeof mockApi>[0] = {}) {
  seedSession()
  const api = mockApi({ 'GET /users/7': { body: jane }, ...routes })
  renderAt('/account')
  await screen.findByRole('heading', { level: 1, name: 'Your account' })
  return api
}

describe('session', () => {
  it('restores a stored session and checks it with the API', async () => {
    seedSession()
    const { calls } = mockApi({
      'GET /users/7': { body: { ...jane, name: 'Jane Renamed' } },
    })
    renderAt('/')
    const account = await screen.findByRole('link', { name: /^Account/ })
    await waitFor(() => expect(account).toHaveTextContent('Jane'))
    expect(
      calls.find((c) => c.path === '/users/7')!.headers.get('Authorization'),
    ).toBe('Bearer tok-123')
    await waitFor(() =>
      expect(
        JSON.parse(localStorage.getItem('landchecker.session')!).user.name,
      ).toBe('Jane Renamed'),
    )
  })

  it('drops a stored session the API rejects', async () => {
    seedSession()
    mockApi({
      'GET /users/7': errorReply(401, 'token_revoked', 'Token is invalid'),
    })
    renderAt('/')
    expect(
      await screen.findByRole('link', { name: 'Log in' }),
    ).toBeInTheDocument()
    expect(localStorage.getItem('landchecker.session')).toBeNull()
  })

  it('ignores an expired stored session without calling the API', () => {
    seedSession({ expiresAt: new Date(Date.now() - 1000).toISOString() })
    const { calls } = mockApi({})
    renderAt('/')
    expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument()
    expect(calls.some((c) => c.path.startsWith('/users'))).toBe(false)
  })

  it('opens the websocket with the token while logged in', async () => {
    await openAccount()
    expect(FakeWebSocket.withToken()!.url).toBe(
      'ws://localhost:3000/cable?token=tok-123',
    )
  })

  it('logs out here when the server ends the session elsewhere', async () => {
    await openAccount()
    const ws = FakeWebSocket.withToken()!
    act(() => {
      ws.open()
      ws.receive({
        type: 'disconnect',
        reason: 'unauthorized',
        reconnect: false,
      })
    })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Log in' }),
    ).toBeInTheDocument()
    expect(localStorage.getItem('landchecker.session')).toBeNull()
  })
})

describe('AccountPage', () => {
  it('sends a logged-out person to log in, then back here', () => {
    renderAt('/account')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Log in' }),
    ).toBeInTheDocument()
    expect(location()).toBe('/login')
  })

  it('shows the name and email', async () => {
    await openAccount()
    expect(screen.getByLabelText('Name')).toHaveValue('Jane Doe')
    expect(screen.getByLabelText('Email')).toHaveValue('jane@example.com')
  })

  it('saves only the changed details and updates the header', async () => {
    const { calls } = await openAccount({
      'PATCH /users/7': { body: { ...jane, name: 'Janet Doe' } },
    })
    fill('Name', 'Janet Doe')
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Saved')
    const patch = calls.find((c) => c.method === 'PATCH')!
    expect(patch.body).toEqual({ user: { name: 'Janet Doe' } })
    expect(screen.getByRole('link', { name: /^Account/ })).toHaveTextContent(
      'Janet',
    )
  })

  it('shows the API field error for a taken email', async () => {
    await openAccount({
      'PATCH /users/7': errorReply(
        422,
        'validation_failed',
        'Validation failed',
        {
          details: { email: ['has already been taken'] },
        },
      ),
    })
    fill('Email', 'taken@example.com')
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(
      await screen.findByText('Email has already been taken'),
    ).toBeInTheDocument()
  })

  it('changes the password, then asks to log in again', async () => {
    const { calls } = await openAccount({
      'PATCH /users/7': { body: jane },
    })
    fill('New password', 'newpassword1')
    fill('Confirm new password', 'newpassword1')
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }))
    expect(
      await screen.findByText(
        'Password changed. Log in with your new password.',
      ),
    ).toBeInTheDocument()
    expect(location()).toBe('/login')
    expect(calls.find((c) => c.method === 'PATCH')!.body).toEqual({
      user: { password: 'newpassword1' },
    })
    expect(localStorage.getItem('landchecker.session')).toBeNull()
  })

  it('checks the new password before sending it', async () => {
    const { calls } = await openAccount()
    fill('New password', 'short')
    fill('Confirm new password', 'other')
    fireEvent.click(screen.getByRole('button', { name: 'Change password' }))
    expect(
      screen.getByText('Password must be at least 8 characters'),
    ).toBeInTheDocument()
    expect(screen.getByText('Passwords do not match')).toBeInTheDocument()
    expect(calls.some((c) => c.method === 'PATCH')).toBe(false)
  })

  it('logs out with the API and forgets the session', async () => {
    const { calls } = await openAccount({ 'DELETE /logout': { status: 204 } })
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    expect(
      await screen.findByRole('link', { name: 'Log in' }),
    ).toBeInTheDocument()
    expect(location()).toBe('/')
    expect(
      calls.some((c) => c.method === 'DELETE' && c.path === '/logout'),
    ).toBe(true)
    expect(localStorage.getItem('landchecker.session')).toBeNull()
    expect(FakeWebSocket.withToken()!.closed).toBe(true)
  })

  it('still logs out here when the server cannot be reached', async () => {
    await openAccount()
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('offline'))
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))
    expect(
      await screen.findByRole('link', { name: 'Log in' }),
    ).toBeInTheDocument()
  })

  it('deletes the account after a confirmation', async () => {
    const { calls } = await openAccount({ 'DELETE /users/7': { status: 204 } })
    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }))
    const confirm = screen.getByRole('alertdialog', {
      name: "Delete your account? This can't be undone.",
    })
    fireEvent.click(within(confirm).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(
      calls.some((c) => c.path === '/users/7' && c.method === 'DELETE'),
    ).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }))
    fireEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', {
        name: 'Yes, delete my account',
      }),
    )
    expect(
      await screen.findByRole('link', { name: 'Log in' }),
    ).toBeInTheDocument()
    await waitFor(() => expect(location()).toBe('/'))
    expect(localStorage.getItem('landchecker.session')).toBeNull()
  })

  it('signs out when a save finds the token has expired', async () => {
    await openAccount({
      'PATCH /users/7': errorReply(401, 'token_expired', 'Token has expired'),
    })
    fill('Name', 'Janet')
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Log in' }),
    ).toBeInTheDocument()
  })
})
