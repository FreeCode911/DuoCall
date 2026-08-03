import { randomUUID } from 'node:crypto'
import type { Server, Socket } from 'socket.io'
import type {
  ChatMessage,
  ClientToServerEvents,
  IceCandidatePayload,
  SdpPayload,
  ServerToClientEvents,
} from '@duocall/shared'
import { RoomManager } from '../rooms/roomManager.js'
import { sanitizeImage, sanitizeMessageText } from '../utils/validate.js'

type CallSocket = Socket<ClientToServerEvents, ServerToClientEvents>

export function registerSocketHandlers(io: Server<ClientToServerEvents, ServerToClientEvents>): void {
  const rooms = new RoomManager()

  io.on('connection', (socket: CallSocket) => {
    socket.on('ping', (cb) => {
      if (typeof cb === 'function') cb()
    })

    socket.on('create-room', () => {
      const code = rooms.create(socket.id)
      socket.join(code)
      socket.emit('room-created', { code })
    })

    socket.on('join-room', (rawCode) => {
      const res = rooms.join(socket.id, rawCode)
      if (!res.ok) {
        socket.emit(res.reason === 'full' ? 'room-full' : 'room-not-found')
        return
      }
      socket.join(res.code)
      const peerId = rooms.peerOf(socket.id)
      socket.emit('user-joined', { roomId: res.code, peerId: peerId ?? '' })
      if (peerId) {
        io.to(peerId).emit('user-joined', { roomId: res.code, peerId: socket.id })
      }
    })

    socket.on('leave-room', () => {
      const peerId = rooms.peerOf(socket.id)
      const code = rooms.leave(socket.id)
      if (!code) return
      socket.leave(code)
      if (peerId) io.to(peerId).emit('user-left', { roomId: code })
    })

    const relayTarget = (preferred: string): string | null => {
      if (io.sockets.sockets.has(preferred)) return preferred
      return rooms.peerOf(socket.id)
    }

    socket.on('offer', (payload: SdpPayload) => {
      const target = relayTarget(payload.to)
      if (target) io.to(target).emit('offer', payload)
    })

    socket.on('answer', (payload: SdpPayload) => {
      const target = relayTarget(payload.to)
      if (target) io.to(target).emit('answer', payload)
    })

    socket.on('ice-candidate', (payload: IceCandidatePayload) => {
      const target = relayTarget(payload.to)
      if (target) io.to(target).emit('ice-candidate', payload)
    })

    socket.on('track-state', (payload) => {
      const room = rooms.getRoomForSocket(socket.id)
      if (!room) return
      socket.to(room.code).emit('track-state', payload)
    })

    socket.on('send-message', (input) => {
      const room = rooms.getRoomForSocket(socket.id)
      if (!room) return
      const text = sanitizeMessageText(input.text ?? '')
      const image = input.image ? sanitizeImage(input.image) : undefined
      if (!text && !image) return
      const message: ChatMessage = {
        id: input.id ?? randomUUID(),
        senderId: socket.id,
        roomId: room.code,
        text,
        image,
        timestamp: input.timestamp ?? Date.now(),
        readBy: [],
        deleted: false,
      }
      socket.to(room.code).emit('receive-message', message)
    })

    socket.on('typing', () => {
      const room = rooms.getRoomForSocket(socket.id)
      if (!room) return
      socket.to(room.code).emit('typing', { from: socket.id })
    })

    socket.on('stop-typing', () => {
      const room = rooms.getRoomForSocket(socket.id)
      if (!room) return
      socket.to(room.code).emit('stop-typing', { from: socket.id })
    })

    socket.on('read-receipt', (payload) => {
      const room = rooms.getRoomForSocket(socket.id)
      if (!room) return
      socket
        .to(room.code)
        .emit('read-receipt', { messageId: payload.messageId, readerId: socket.id })
    })

    socket.on('delete-message', (payload) => {
      const room = rooms.getRoomForSocket(socket.id)
      if (!room) return
      socket.to(room.code).emit('delete-message', { messageId: payload.messageId })
    })

    socket.on('disconnect', () => {
      const peerId = rooms.peerOf(socket.id)
      const code = rooms.leave(socket.id)
      if (!code) return
      socket.leave(code)
      if (peerId) io.to(peerId).emit('user-left', { roomId: code })
    })
  })
}
