import { ROOM_EXPIRE_MINUTES, ROOM_MAX_USERS } from '@duocall/shared'
import { generateCode, normalizeCode } from '../utils/code.js'

interface Room {
  code: string
  sockets: string[]
  expiresAt: number
  timer: NodeJS.Timeout
}

export type JoinResult = { ok: true; code: string } | { ok: false; reason: 'full' | 'not-found' }

export class RoomManager {
  private rooms = new Map<string, Room>()
  private bySocket = new Map<string, string>()

  create(socketId: string): string {
    this.leave(socketId)
    let code = generateCode()
    while (this.rooms.has(code)) code = generateCode()
    const expiresAt = Date.now() + ROOM_EXPIRE_MINUTES * 60_000
    const timer = setTimeout(() => this.expire(code), ROOM_EXPIRE_MINUTES * 60_000)
    timer.unref?.()
    this.rooms.set(code, { code, sockets: [socketId], expiresAt, timer })
    this.bySocket.set(socketId, code)
    return code
  }

  join(socketId: string, inputCode: string): JoinResult {
    const code = normalizeCode(inputCode)
    if (!code || !this.rooms.has(code)) return { ok: false, reason: 'not-found' }
    const room = this.rooms.get(code) as Room
    if (room.expiresAt < Date.now()) {
      this.expire(code)
      return { ok: false, reason: 'not-found' }
    }
    if (room.sockets.length >= ROOM_MAX_USERS) return { ok: false, reason: 'full' }
    this.leave(socketId)
    room.sockets.push(socketId)
    this.bySocket.set(socketId, code)
    return { ok: true, code }
  }

  leave(socketId: string): string | null {
    const code = this.bySocket.get(socketId)
    if (!code) return null
    this.bySocket.delete(socketId)
    const room = this.rooms.get(code)
    if (!room) return null
    room.sockets = room.sockets.filter((s) => s !== socketId)
    if (room.sockets.length === 0) this.delete(code)
    return code
  }

  getRoom(code: string): Room | undefined {
    return this.rooms.get(code)
  }

  getRoomForSocket(socketId: string): Room | undefined {
    const code = this.bySocket.get(socketId)
    return code ? this.rooms.get(code) : undefined
  }

  peerOf(socketId: string): string | null {
    const room = this.getRoomForSocket(socketId)
    if (!room) return null
    return room.sockets.find((s) => s !== socketId) ?? null
  }

  private delete(code: string): void {
    const room = this.rooms.get(code)
    if (!room) return
    clearTimeout(room.timer)
    this.rooms.delete(code)
    for (const s of room.sockets) this.bySocket.delete(s)
  }

  private expire(code: string): void {
    this.delete(code)
  }
}
