export function isAppOpen(): boolean {
  return true
}

export function markAppOpen(): void {
  /* no-op */
}

export function markAppClosed(): void {
  /* no-op */
}

export function redirectAway(): void {
  /* no-op */
}

export type Route = { name: 'home' } | { name: 'call'; callId: string }

export function parseRoute(pathname: string, search: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/call') return { name: 'call', callId: '' }
  const params = new URLSearchParams(search)
  const callId = params.get('call')
  if (callId) return { name: 'call', callId }
  return { name: 'home' }
}

export function buildCallUrl(callId: string): string {
  return `/?call=${encodeURIComponent(callId)}`
}

export function generateCallId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let id = ''
  for (let i = 0; i < 8; i++) {
    id += chars[Math.floor(Math.random() * chars.length)]
  }
  return id
}
