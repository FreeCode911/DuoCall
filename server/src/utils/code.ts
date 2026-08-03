import { ROOM_CODE_LENGTH, ROOM_CODE_PATTERN } from '@duocall/shared'

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

function randomChar(): string {
  return ALPHABET[Math.floor(Math.random() * ALPHABET.length)] as string
}

export function generateCode(): string {
  let raw = ''
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) raw += randomChar()
  return `${raw.slice(0, 4)}-${raw.slice(4)}`
}

export function normalizeCode(input: string): string | null {
  const cleaned = input
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
  if (cleaned.length !== ROOM_CODE_LENGTH) return null
  return `${cleaned.slice(0, 4)}-${cleaned.slice(4)}`
}

export function isValidCode(code: string): boolean {
  return ROOM_CODE_PATTERN.test(code)
}
