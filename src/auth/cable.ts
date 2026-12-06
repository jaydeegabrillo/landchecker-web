// The API's /cable WebSocket (ActionCable protocol).
import { apiUrl } from '../config'

const RECONNECT_MS = 3000

/** The socket address; with no token the visitor is anonymous. */
export function cableUrl(base: string, token?: string): string {
  const url = `${base.replace(/^http/, 'ws')}/cable`
  return token ? `${url}?token=${encodeURIComponent(token)}` : url
}

type CableMessage = {
  type?: string
  reconnect?: boolean
  identifier?: string
  message?: unknown
}

/**
 * Opens the socket and, after the server's welcome, subscribes to each
 * channel, passing it that channel's messages. Without a token only public
 * channels (PropertyUpdatesChannel) are allowed. When the server says not to
 * reconnect (the token was revoked or expired, or the account was deleted),
 * calls onSignedOut and stops. Any other close reconnects after 3 seconds.
 * Returns a function that closes the socket for good.
 */
export function connectCable(opts: {
  token?: string
  channels: Record<string, (message: unknown) => void>
  onSignedOut?: () => void
}): () => void {
  const byIdentifier = new Map(
    Object.entries(opts.channels).map(([channel, onMessage]) => [
      JSON.stringify({ channel }),
      onMessage,
    ]),
  )
  let stopped = false
  let socket: WebSocket | null = null
  let timer: ReturnType<typeof setTimeout> | undefined

  function open() {
    const ws = new WebSocket(cableUrl(apiUrl, opts.token))
    socket = ws
    ws.onmessage = (event) => {
      let data: CableMessage
      try {
        data = JSON.parse(String(event.data))
      } catch {
        return
      }
      if (data.type === 'welcome') {
        for (const identifier of byIdentifier.keys())
          ws.send(JSON.stringify({ command: 'subscribe', identifier }))
      } else if (data.type === 'disconnect' && data.reconnect === false) {
        stopped = true
        opts.onSignedOut?.()
      } else if (data.type === undefined && data.identifier) {
        byIdentifier.get(data.identifier)?.(data.message)
      }
    }
    ws.onclose = () => {
      if (stopped) return
      timer = setTimeout(open, RECONNECT_MS)
    }
  }

  open()
  return () => {
    stopped = true
    clearTimeout(timer)
    socket?.close()
  }
}
