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

export type Route = { name: 'home' } | { name: 'call' }

export function parseRoute(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/call') return { name: 'call' }
  return { name: 'home' }
}
