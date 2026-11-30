import { io, type Socket } from 'socket.io-client'
import type { ClientToServerEvents, ServerToClientEvents } from '@duocall/shared'

export type DuoCallSocket = Socket<ServerToClientEvents, ClientToServerEvents>

let socket: DuoCallSocket | null = null
let isWakingUp = false
let wakeUpListeners: Set<() => void> = new Set()

function notifyWakeUpChange(): void {
  wakeUpListeners.forEach((fn) => fn())
}

export function getIsWakingUp(): boolean {
  return isWakingUp
}

export function subscribeWakeUp(fn: () => void): () => void {
  wakeUpListeners.add(fn)
  return () => wakeUpListeners.delete(fn)
}

function getSocketUrl(): string {
  const envUrl = import.meta.env.VITE_SOCKET_URL
  if (envUrl) return envUrl
  return window.location.origin
}

function getApiUrl(): string {
  const envUrl = import.meta.env.VITE_API_URL
  if (envUrl) return envUrl
  const socketUrl = getSocketUrl()
  return socketUrl.replace(/^wss?:/, 'https:').replace(/\/socket\.io.*$/, '') + '/api'
}

async function waitForServerWakeUp(maxAttempts = 10): Promise<boolean> {
  const apiUrl = getApiUrl()
  let delay = 2000

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const res = await fetch(`${apiUrl}/health`, { method: 'GET', cache: 'no-store' })
      if (res.ok) return true
    } catch {
      /* ignore */
    }
    await new Promise((r) => setTimeout(r, delay))
    delay = Math.min(delay * 2, 30000)
  }
  return false
}

export function getSocket(): DuoCallSocket {
  if (!socket) {
    socket = io(getSocketUrl(), {
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 700,
      reconnectionDelayMax: 3000,
      timeout: 10000,
    })

    socket.on('connect_error', async (err) => {
      if (isWakingUp) return
      if (err.message?.includes('xhr poll error') || err.message?.includes('websocket error')) {
        isWakingUp = true
        notifyWakeUpChange()
        const ok = await waitForServerWakeUp()
        isWakingUp = false
        notifyWakeUpChange()
        if (ok) {
          socket?.connect()
        }
      }
    })
  }
  return socket
}

export function disconnectSocket(): void {
  socket?.disconnect()
}
