import { act, fireEvent, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { pushPropertyUpdate } from '../test/fakeBackend'
import { scrollToEnd } from '../test/fakeIntersectionObserver'
import { renderAt } from '../test/renderApp'

// Counts renders of each card through its price, a child that reads nothing
// but its props: it renders again only when its card does.
const renders = vi.hoisted(() => new Map<number, number>())
vi.mock('./PriceTag', async (importOriginal) => {
  const { default: PriceTag } =
    await importOriginal<typeof import('./PriceTag')>()
  return {
    default: (props: Parameters<typeof PriceTag>[0]) => {
      const id = props.property.id
      renders.set(id, (renders.get(id) ?? 0) + 1)
      return <PriceTag {...props} />
    },
  }
})

async function firstPage() {
  await screen.findByText('Showing 9 of 30')
  const ids = screen
    .getAllByRole('article')
    .map((a) =>
      Number(a.querySelector('h2 a')!.getAttribute('href')!.split('/').pop()),
    )
  return { ids, counts: () => ids.map((id) => renders.get(id)) }
}

describe('PropertyCard re-renders', () => {
  it('leaves the cards alone when the page around them re-renders', async () => {
    renders.clear()
    renderAt('/properties')
    const { counts } = await firstPage()
    const before = counts()
    fireEvent.click(screen.getByRole('button', { name: /^Filters/ }))
    expect(counts()).toEqual(before)
  })

  it('leaves the cards already shown alone when the next page loads', async () => {
    renders.clear()
    renderAt('/properties')
    const { counts } = await firstPage()
    const before = counts()
    await scrollToEnd()
    await screen.findByText('Showing 18 of 30')
    expect(counts()).toEqual(before)
  })

  it('re-renders only the card of the property that changed live', async () => {
    renders.clear()
    renderAt('/properties')
    const { ids, counts } = await firstPage()
    const before = counts()
    act(() => {
      pushPropertyUpdate({
        id: ids[2],
        status: 'under_offer',
        changed_at: '2026-12-06T10:00:00Z',
      })
    })
    const after = counts()
    expect(after[2]).toBeGreaterThan(before[2]!)
    expect([...after.slice(0, 2), ...after.slice(3)]).toEqual([
      ...before.slice(0, 2),
      ...before.slice(3),
    ])
  })
})
