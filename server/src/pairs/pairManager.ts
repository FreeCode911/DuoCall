export type RequestResult =
  | { state: 'waiting' }
  | { state: 'paired'; peerId: string }
  | { state: 'busy' }

export class PairManager {
  private waiting = new Map<string, string>()
  private pairs = new Map<string, string>()

  request(socketId: string, code: string): RequestResult {
    const existing = this.pairs.get(socketId)
    if (existing) return { state: 'paired', peerId: existing }
    if (this.waiting.get(code) === socketId) return { state: 'waiting' }

    const waiter = this.waiting.get(code)
    if (waiter) {
      this.waiting.delete(code)
      this.pairs.set(socketId, waiter)
      this.pairs.set(waiter, socketId)
      return { state: 'paired', peerId: waiter }
    }

    if (this.pairs.size > 0) return { state: 'busy' }
    this.waiting.set(code, socketId)
    return { state: 'waiting' }
  }

  peerOf(socketId: string): string | null {
    return this.pairs.get(socketId) ?? null
  }

  leave(socketId: string): string | null {
    const peer = this.peerOf(socketId)
    if (peer) {
      this.pairs.delete(socketId)
      this.pairs.delete(peer)
      return peer
    }
    for (const [code, s] of this.waiting) {
      if (s === socketId) {
        this.waiting.delete(code)
        return null
      }
    }
    return null
  }
}
