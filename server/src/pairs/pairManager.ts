export type RequestResult =
  | { state: 'waiting' }
  | { state: 'paired'; peerId: string }
  | { state: 'busy' }

export class RoomManager {
  private rooms = new Map<string, Set<string>>()

  request(socketId: string, callId: string): RequestResult {
    const room = this.rooms.get(callId)

    if (!room) {
      this.rooms.set(callId, new Set([socketId]))
      return { state: 'waiting' }
    }

    if (room.size >= 2) {
      return { state: 'busy' }
    }

    if (room.has(socketId)) {
      return { state: 'waiting' }
    }

    room.add(socketId)

    const peers = Array.from(room)
    const peerId = peers.find((id) => id !== socketId)

    if (peerId) {
      return { state: 'paired', peerId }
    }

    return { state: 'waiting' }
  }

  peerOf(socketId: string): string | null {
    for (const room of this.rooms.values()) {
      if (room.has(socketId)) {
        const peers = Array.from(room)
        return peers.find((id) => id !== socketId) ?? null
      }
    }
    return null
  }

  leave(socketId: string): string | null {
    for (const [callId, room] of this.rooms) {
      if (room.has(socketId)) {
        room.delete(socketId)
        const peerId = this.peerOf(socketId)
        if (room.size === 0) {
        }
        return peerId
      }
    }
    return null
  }

  getRoomSize(callId: string): number {
    return this.rooms.get(callId)?.size ?? 0
  }

  hasRoom(callId: string): boolean {
    return this.rooms.has(callId)
  }
}