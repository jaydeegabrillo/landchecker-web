import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { failBackend, recoverBackend } from '../test/fakeBackend'
import { jane, mockApi } from '../test/mockApi'
import { renderAt } from '../test/renderApp'
import { sampleProperties } from '../test/sampleProperties'
import { logInAsJane, seedSession } from '../test/session'

const title = (id: number) => sampleProperties.find((p) => p.id === id)!.title

function page(ids: number[], pageNumber: number, totalPages: number) {
  return {
    body: {
      data: ids.map((id) => sampleProperties.find((p) => p.id === id)),
      meta: {
        page: pageNumber,
        per_page: 12,
        total: 14,
        total_pages: totalPages,
      },
    },
  }
}

describe('MyListingsPage', () => {
  it('is in the Properties menu', () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('button', { name: 'Properties' }))
    expect(screen.getByRole('link', { name: 'My listings' })).toHaveAttribute(
      'href',
      '/my-listings',
    )
  })

  it('asks a logged-out visitor to log in first', async () => {
    renderAt('/my-listings')
    const main = screen.getByRole('main')
    expect(
      await within(main).findByRole('heading', {
        level: 2,
        name: 'Log in to see your listings',
      }),
    ).toBeInTheDocument()
    expect(within(main).getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login',
    )
  })

  it("lists only the logged-in seller's properties, newest first", async () => {
    logInAsJane()
    renderAt('/my-listings')
    expect(
      await screen.findByRole('heading', { level: 1, name: /2 listed/ }),
    ).toBeInTheDocument()
    const cards = screen.getAllByRole('article')
    expect(cards).toHaveLength(2)
    expect(cards[0]).toHaveTextContent(title(4))
    expect(cards[1]).toHaveTextContent(title(9))
    expect(
      screen.getByRole('link', { name: 'List a property' }),
    ).toHaveAttribute('href', '/sell')
  })

  it('opens a listing with a way back to my listings', async () => {
    logInAsJane()
    renderAt('/my-listings')
    const [first] = await screen.findAllByRole('article')
    fireEvent.click(within(first).getByRole('link'))
    expect(
      await screen.findByRole('link', { name: 'Back to my listings' }),
    ).toHaveAttribute('href', '/my-listings')
  })

  it('shows an empty state with a way to list a property', async () => {
    seedSession()
    mockApi({
      'GET /users/7': { body: jane },
      'GET /users/7/properties': {
        body: {
          data: [],
          meta: { page: 1, per_page: 12, total: 0, total_pages: 0 },
        },
      },
    })
    renderAt('/my-listings')
    expect(
      await screen.findByText("You haven't listed anything yet"),
    ).toBeInTheDocument()
    expect(
      screen.getAllByRole('link', { name: 'List a property' }).at(-1),
    ).toHaveAttribute('href', '/sell')
  })

  it('loads more listings when there is another page', async () => {
    seedSession()
    const { calls } = mockApi({
      'GET /users/7': { body: jane },
      'GET /users/7/properties': (call) =>
        call.query.get('page') === '2'
          ? page([9], 2, 2)
          : page([1, 2, 3, 4, 5, 7, 8, 10, 11, 12, 13, 14], 1, 2),
    })
    renderAt('/my-listings')
    expect(await screen.findAllByRole('article')).toHaveLength(12)
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }))
    expect(await screen.findByText(title(9))).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(13)
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull()
    const listCalls = calls.filter((c) => c.path === '/users/7/properties')
    expect(listCalls[0].headers.get('Authorization')).toBe('Bearer tok-123')
    expect(listCalls.map((c) => c.query.get('page'))).toEqual(['1', '2'])
  })

  it('shows an error state with a retry when the API fails', async () => {
    logInAsJane()
    failBackend()
    renderAt('/my-listings')
    const alert = await screen.findByRole('alert')
    recoverBackend()
    fireEvent.click(within(alert).getByRole('button', { name: 'Try again' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: /2 listed/ }),
    ).toBeInTheDocument()
  })
})
