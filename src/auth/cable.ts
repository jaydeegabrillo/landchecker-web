// The /cable WebSocket (ActionCable protocol) for the logged-in person.
import { apiUrl } from '../config'

const USER_CHANNEL = JSON.stringify({ channel: 'UserChannel' })
const RECONNECT_MS = 3000

export function cableUrl(base: string, token: string): string {
  return `${base.replace(/^http/, 'ws')}/cable?token=${encodeURIComponent(token)}`
}

type CableMessage = {
  type?: string
  reconnect?: boolean
  identifier?: string
  message?: unknown
}

/**
 * Opens the socket and subscribes to UserChannel. When the server says not to
 * reconnect (the token was revoked or expired, or the account was deleted),
 * calls onSignedOut and stops. Any other close reconnects after 3 seconds.
 * Returns a function that closes the socket for good.
 */
export function connectCable(
  token: string,
  handlers: { onSignedOut: () => void; onMessage?: (m: unknown) => void },
): () => void {
  let stopped = false
  let socket: WebSocket | null = null
  let timer: ReturnType<typeof setTimeout> | undefined

  function open() {
    const ws = new WebSocket(cableUrl(apiUrl, token))
    socket = ws
    ws.onmessage = (event) => {
      let data: CableMessage
      try {
        data = JSON.parse(String(event.data))
      } catch {
        return
      }
      if (data.type === 'welcome') {
        ws.send(
          JSON.stringify({ command: 'subscribe', identifier: USER_CHANNEL }),
        )
      } else if (data.type === 'disconnect' && data.reconnect === false) {
        stopped = true
        handlers.onSignedOut()
      } else if (data.type === undefined && data.identifier === USER_CHANNEL) {
        handlers.onMessage?.(data.message)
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
