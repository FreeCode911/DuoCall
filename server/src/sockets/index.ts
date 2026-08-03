import { randomUUID } from 'node:crypto'
import type { Server, Socket } from 'socket.io'
import type {
  ChatMessage,
  ClientToServerEvents,
  IceCandidatePayload,
  SdpPayload,
  ServerToClientEvents,
} from '@duocall/shared'
import { isValidConnectCode, normalizeConnectCode } from '@duocall/shared'
import { PairManager } from '../pairs/pairManager.js'
import { sanitizeImage, sanitizeMessageText } from '../utils/validate.js'

type CallSocket = Socket<ClientToServerEvents, ServerToClientEvents>

export function registerSocketHandlers(io: Server<ClientToServerEvents, ServerToClientEvents>): void {
  const pairs = new PairManager()

  io.on('connection', (socket: CallSocket) => {
    socket.on('ping', (cb) => {
      if (typeof cb === 'function') cb()
    })

    socket.on('connect-request', (input) => {
      const code = normalizeConnectCode(String(input?.code ?? ''))
      if (!isValidConnectCode(code)) {
        socket.emit('connection-status', { state: 'invalid-code' })
        return
      }
      const result = pairs.request(socket.id, code)
      if (result.state === 'waiting') {
        socket.emit('connection-status', { state: 'waiting' })
        return
      }
      if (result.state === 'busy') {
        socket.emit('connection-status', { state: 'busy' })
        return
      }
      socket.emit('connection-status', { state: 'paired', peerId: result.peerId })
      io.to(result.peerId).emit('connection-status', { state: 'paired', peerId: socket.id })
    })

    socket.on('leave-connection', () => {
      const peerId = pairs.leave(socket.id)
      if (peerId) io.to(peerId).emit('user-left')
    })

    socket.on('offer', (payload: SdpPayload) => {
      if (io.sockets.sockets.has(payload.to)) io.to(payload.to).emit('offer', payload)
    })

    socket.on('answer', (payload: SdpPayload) => {
      if (io.sockets.sockets.has(payload.to)) io.to(payload.to).emit('answer', payload)
    })

    socket.on('ice-candidate', (payload: IceCandidatePayload) => {
      if (io.sockets.sockets.has(payload.to)) io.to(payload.to).emit('ice-candidate', payload)
    })

    socket.on('track-state', (payload) => {
      const peerId = pairs.peerOf(socket.id)
      if (!peerId) return
      io.to(peerId).emit('track-state', payload)
    })

    socket.on('send-message', (input) => {
      const peerId = pairs.peerOf(socket.id)
      if (!peerId) return
      const text = sanitizeMessageText(input.text ?? '')
      const image = input.image ? sanitizeImage(input.image) : undefined
      if (!text && !image) return
      const message: ChatMessage = {
        id: input.id ?? randomUUID(),
        senderId: socket.id,
        roomId: '',
        text,
        image,
        timestamp: input.timestamp ?? Date.now(),
        readBy: [],
        deleted: false,
      }
      io.to(peerId).emit('receive-message', message)
    })

    socket.on('typing', () => {
      const peerId = pairs.peerOf(socket.id)
      if (peerId) io.to(peerId).emit('typing', { from: socket.id })
    })

    socket.on('stop-typing', () => {
      const peerId = pairs.peerOf(socket.id)
      if (peerId) io.to(peerId).emit('stop-typing', { from: socket.id })
    })

    socket.on('read-receipt', (payload) => {
      const peerId = pairs.peerOf(socket.id)
      if (!peerId) return
      io.to(peerId).emit('read-receipt', { messageId: payload.messageId, readerId: socket.id })
    })

    socket.on('delete-message', (payload) => {
      const peerId = pairs.peerOf(socket.id)
      if (!peerId) return
      io.to(peerId).emit('delete-message', { messageId: payload.messageId })
    })

    socket.on('disconnect', () => {
      const peerId = pairs.leave(socket.id)
      if (peerId) io.to(peerId).emit('user-left')
    })
  })
}
