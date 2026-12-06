import { afterEach, describe, expect, it, vi } from 'vitest'
import { FakeWebSocket } from '../test/fakeWebSocket'
import { cableUrl, connectCable } from './cable'

const SUBSCRIBE = {
  command: 'subscribe',
  identifier: JSON.stringify({ channel: 'UserChannel' }),
}

describe('cableUrl', () => {
  it('turns the API address into a websocket address with the token', () => {
    expect(cableUrl('http://localhost:3000', 'a b')).toBe(
      'ws://localhost:3000/cable?token=a%20b',
    )
    expect(cableUrl('https://api.example.com', 't')).toBe(
      'wss://api.example.com/cable?token=t',
    )
    expect(cableUrl('http://localhost:3000')).toBe('ws://localhost:3000/cable')
  })
})

describe('connectCable', () => {
  afterEach(() => vi.useRealTimers())

  it('subscribes to UserChannel after the welcome', () => {
    const stop = connectCable({
      token: 'tok',
      channels: { UserChannel: vi.fn() },
      onSignedOut: vi.fn(),
    })
    const ws = FakeWebSocket.latest()!
    expect(ws.url).toBe('ws://localhost:3000/cable?token=tok')
    ws.open()
    expect(ws.sent).toEqual([])
    ws.receive({ type: 'welcome' })
    expect(ws.sent).toEqual([SUBSCRIBE])
    stop()
  })

  it('passes UserChannel messages on, and ignores pings and confirmations', () => {
    const onMessage = vi.fn()
    const stop = connectCable({
      token: 'tok',
      channels: { UserChannel: onMessage },
      onSignedOut: vi.fn(),
    })
    const ws = FakeWebSocket.latest()!
    ws.open()
    ws.receive({ type: 'welcome' })
    ws.receive({ type: 'ping', message: 1 })
    ws.receive({
      type: 'confirm_subscription',
      identifier: SUBSCRIBE.identifier,
    })
    ws.receive({ identifier: SUBSCRIBE.identifier, message: { hello: 'you' } })
    expect(onMessage).toHaveBeenCalledTimes(1)
    expect(onMessage).toHaveBeenCalledWith({ hello: 'you' })
    stop()
  })

  it('signs out when the server says not to reconnect', () => {
    const onSignedOut = vi.fn()
    connectCable({
      token: 'tok',
      channels: { UserChannel: vi.fn() },
      onSignedOut,
    })
    const ws = FakeWebSocket.latest()!
    ws.open()
    ws.receive({ type: 'disconnect', reason: 'unauthorized', reconnect: false })
    expect(onSignedOut).toHaveBeenCalledTimes(1)
    ws.serverClose()
    expect(FakeWebSocket.instances).toHaveLength(1)
  })

  it('reconnects 3 seconds after any other close', () => {
    vi.useFakeTimers()
    const onSignedOut = vi.fn()
    const stop = connectCable({
      token: 'tok',
      channels: { UserChannel: vi.fn() },
      onSignedOut,
    })
    const first = FakeWebSocket.latest()!
    first.open()
    first.receive({ type: 'disconnect', reason: 'remote', reconnect: true })
    first.serverClose()
    vi.advanceTimersByTime(2999)
    expect(FakeWebSocket.instances).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(FakeWebSocket.instances).toHaveLength(2)
    expect(onSignedOut).not.toHaveBeenCalled()
    stop()
  })

  it('connects without a token for public channels', () => {
    const stop = connectCable({
      channels: { PropertyUpdatesChannel: vi.fn() },
    })
    expect(FakeWebSocket.latest()!.url).toBe('ws://localhost:3000/cable')
    stop()
  })

  it('subscribes to every channel and passes each its own messages', () => {
    const onUser = vi.fn()
    const onUpdates = vi.fn()
    const stop = connectCable({
      token: 'tok',
      channels: { UserChannel: onUser, PropertyUpdatesChannel: onUpdates },
    })
    const ws = FakeWebSocket.latest()!
    ws.open()
    ws.receive({ type: 'welcome' })
    const updates = JSON.stringify({ channel: 'PropertyUpdatesChannel' })
    expect(ws.sent).toEqual([
      SUBSCRIBE,
      { command: 'subscribe', identifier: updates },
    ])
    ws.receive({ identifier: updates, message: { id: 5 } })
    expect(onUpdates).toHaveBeenCalledWith({ id: 5 })
    expect(onUser).not.toHaveBeenCalled()
    stop()
  })

  it('closes and stops reconnecting when stopped', () => {
    vi.useFakeTimers()
    const stop = connectCable({
      token: 'tok',
      channels: { UserChannel: vi.fn() },
      onSignedOut: vi.fn(),
    })
    const ws = FakeWebSocket.latest()!
    ws.open()
    stop()
    expect(ws.closed).toBe(true)
    vi.advanceTimersByTime(10_000)
    expect(FakeWebSocket.instances).toHaveLength(1)
  })
})
