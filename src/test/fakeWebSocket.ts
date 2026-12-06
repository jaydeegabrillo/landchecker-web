/** A stand-in for the browser WebSocket: tests drive it by hand. */
export class FakeWebSocket {
  static instances: FakeWebSocket[] = []
  static readonly OPEN = 1
  url: string
  sent: unknown[] = []
  readyState = 0
  closed = false
  onopen: (() => void) | null = null
  onmessage: ((e: { data: string }) => void) | null = null
  onclose: (() => void) | null = null

  constructor(url: string) {
    this.url = url
    FakeWebSocket.instances.push(this)
  }

  send(data: string) {
    this.sent.push(JSON.parse(data))
  }

  close() {
    if (this.closed) return
    this.closed = true
    this.readyState = 3
    this.onclose?.()
  }

  // Test helpers
  open() {
    this.readyState = 1
    this.onopen?.()
  }
  receive(message: unknown) {
    this.onmessage?.({ data: JSON.stringify(message) })
  }
  serverClose() {
    this.closed = true
    this.readyState = 3
    this.onclose?.()
  }

  static latest(): FakeWebSocket | undefined {
    return FakeWebSocket.instances[FakeWebSocket.instances.length - 1]
  }
  /** The newest logged-in socket (the app also keeps an anonymous one open). */
  static withToken(): FakeWebSocket | undefined {
    return FakeWebSocket.instances.findLast((ws) => ws.url.includes('token='))
  }
  static reset() {
    FakeWebSocket.instances = []
  }
}
