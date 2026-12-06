import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { jane, mockApi, type Call } from '../test/mockApi'
import { renderAt } from '../test/renderApp'
import { seedSession } from '../test/session'

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

describe('SellPage', () => {
  it('is in the Properties menu', async () => {
    renderAt('/')
    fireEvent.click(screen.getByRole('button', { name: 'Properties' }))
    expect(screen.getByRole('link', { name: 'Sell' })).toHaveAttribute(
      'href',
      '/sell',
    )
  })

  it('asks a logged-out visitor to log in first', async () => {
    renderAt('/sell')
    const main = screen.getByRole('main')
    expect(
      await within(main).findByRole('heading', {
        name: 'Log in to list your property',
      }),
    ).toBeInTheDocument()
    expect(within(main).getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login',
    )
  })

  it('creates the listing and opens it', async () => {
    seedSession()
    const calls: Call[] = []
    mockApi({
      'GET /users/7': { body: jane },
      'POST /properties': (call) => {
        calls.push(call)
        return { status: 201, body: { id: 501 } }
      },
    })
    renderAt('/sell')

    fill('Title', 'Sunny cottage with garden')
    fill('Description', 'Two bedrooms and a big backyard.')
    fill('Listing type', 'rent')
    fill('Property type', 'house')
    fill('Price', '650')
    fill('Bedrooms', '2')
    fill('Address', '5 Rose St')
    fill('Suburb or city', 'Fitzroy')
    fireEvent.click(screen.getByRole('button', { name: 'Publish listing' }))

    await screen.findByText('/properties/501')
    expect(calls[0].headers.get('Authorization')).toBe('Bearer tok-123')
    expect(calls[0].body).toEqual({
      property: {
        title: 'Sunny cottage with garden',
        description: 'Two bedrooms and a big backyard.',
        listing_type: 'rent',
        property_type: 'house',
        price: 650,
        rooms: 2,
        address: '5 Rose St',
        suburb_or_city: 'Fitzroy',
      },
    })
  })

  it("shows the API's message next to each field it rejects", async () => {
    seedSession()
    mockApi({
      'GET /users/7': { body: jane },
      'POST /properties': {
        status: 422,
        body: {
          error: {
            code: 'validation_failed',
            message: 'Validation failed',
            details: { title: ["can't be blank"], price: ["can't be blank"] },
          },
        },
      },
    })
    renderAt('/sell')
    fireEvent.click(
      await screen.findByRole('button', { name: 'Publish listing' }),
    )

    expect(await screen.findByText("Title can't be blank")).toBeInTheDocument()
    expect(screen.getByText("Price can't be blank")).toBeInTheDocument()
  })
})
