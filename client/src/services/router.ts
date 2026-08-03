import { isValidRoomCode } from './room'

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

export type Route =
  | { name: 'blank' }
  | { name: 'start' }
  | { name: 'join'; code: string }

export function parseRoute(pathname: string, search: string): Route {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/start') return { name: 'start' }
  const joinMatch = path.match(/^\/join\/([A-Za-z0-9-]{4,})$/)
  if (joinMatch) {
    const code = joinMatch[1].trim().toUpperCase()
    if (isValidRoomCode(code)) return { name: 'join', code }
  }
  if (path === '/') {
    const room = new URLSearchParams(search).get('room')
    if (room) {
      const code = room.trim().toUpperCase()
      if (isValidRoomCode(code)) return { name: 'join', code }
    }
    return { name: 'blank' }
  }
  return { name: 'blank' }
}

export function pushUrl(path: string): void {
  try {
    window.history.pushState(null, '', path)
  } catch {
    /* ignore */
  }
}
