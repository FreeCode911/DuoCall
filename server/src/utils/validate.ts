const MAX_TEXT_LENGTH = 4000
const MAX_IMAGE_BYTES = 4 * 1024 * 1024

export function sanitizeMessageText(text: string): string {
  const cleaned = text.replace(/[\u0000-\u001F\u007F]/g, '').trim()
  return cleaned.slice(0, MAX_TEXT_LENGTH)
}

export function sanitizeImage(dataUrl: string): string | undefined {
  if (!dataUrl.startsWith('data:image/')) return undefined
  const estimatedBytes = (dataUrl.length * 3) / 4
  if (estimatedBytes > MAX_IMAGE_BYTES) return undefined
  return dataUrl
}
