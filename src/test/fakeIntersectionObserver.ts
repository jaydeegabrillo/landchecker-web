import { act, waitFor } from '@testing-library/react'
import { expect } from 'vitest'

/**
 * A stand-in for the browser IntersectionObserver (jsdom has none), so tests
 * can say when the end of a list scrolls into view.
 */
export class FakeIntersectionObserver {
  static instances = new Set<FakeIntersectionObserver>()
  /** Whether watched elements are on screen, for observers made from now on. */
  static inView = false

  private elements = new Set<Element>()

  private callback: IntersectionObserverCallback

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback
    FakeIntersectionObserver.instances.add(this)
  }

  observe(el: Element) {
    this.elements.add(el)
    // Like the browser, a new observer reports right away if already in view.
    if (FakeIntersectionObserver.inView)
      queueMicrotask(() => this.elements.has(el) && this.fire(true))
  }

  unobserve(el: Element) {
    this.elements.delete(el)
  }

  disconnect() {
    this.elements.clear()
    FakeIntersectionObserver.instances.delete(this)
  }

  takeRecords() {
    return []
  }

  private fire(isIntersecting: boolean) {
    const entries = [...this.elements].map(
      (target) => ({ target, isIntersecting }) as IntersectionObserverEntry,
    )
    if (entries.length)
      this.callback(entries, this as unknown as IntersectionObserver)
  }

  // Test helpers

  /** The watched elements scroll into view once, then out again. Use in act(). */
  static scrollIntoView() {
    for (const o of [...FakeIntersectionObserver.instances]) o.fire(true)
  }

  /** The watched elements come into view and stay there. Use in act(). */
  static keepInView() {
    FakeIntersectionObserver.inView = true
    FakeIntersectionObserver.scrollIntoView()
  }

  static reset() {
    FakeIntersectionObserver.instances.clear()
    FakeIntersectionObserver.inView = false
  }
}

/**
 * Scrolls to the end of the list once, after waiting for the page to start
 * watching it (effects can run a moment after the list shows).
 */
export async function scrollToEnd() {
  await waitFor(() =>
    expect(FakeIntersectionObserver.instances.size).toBeGreaterThan(0),
  )
  act(() => FakeIntersectionObserver.scrollIntoView())
}
