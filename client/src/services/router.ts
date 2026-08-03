export const CAMOUFLAGE_URL = 'https://m.youtube.com'

const OPEN_FLAG = 'duocall-open'
const OPEN_COOKIE_MAX_AGE = 60

function readOpenCookie(): boolean {
  try {
    return document.cookie
      .split(';')
      .some((part) => part.trim().startsWith(`${OPEN_FLAG}=1`))
  } catch {
    return false
  }
}

export function isAppOpen(): boolean {
  return readOpenCookie()
}

export function markAppOpen(): void {
  try {
    document.cookie = `${OPEN_FLAG}=1; path=/; max-age=${OPEN_COOKIE_MAX_AGE}; SameSite=Lax`
  } catch {
    /* ignore */
  }
}

export function markAppClosed(): void {
  try {
    document.cookie = `${OPEN_FLAG}=1; path=/; max-age=0; SameSite=Lax`
  } catch {
    /* ignore */
  }
}

export function redirectAway(): void {
  try {
    window.location.replace(CAMOUFLAGE_URL)
  } catch {
    /* ignore */
  }
}

export type Route = { name: 'blank' } | { name: 'start' }

export function parseRoute(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/start') return { name: 'start' }
  return { name: 'blank' }
}
