import { io, type Socket } from 'socket.io-client'
import type { ClientToServerEvents, ServerToClientEvents } from '@duocall/shared'

export type DuoCallSocket = Socket<ServerToClientEvents, ClientToServerEvents>

let socket: DuoCallSocket | null = null

export function getSocket(): DuoCallSocket {
  if (!socket) {
    socket = io('/', {
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 700,
      reconnectionDelayMax: 3000,
      timeout: 10000,
    })
  }
  return socket
}

export function disconnectSocket(): void {
  socket?.disconnect()
}
