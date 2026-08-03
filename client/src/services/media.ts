import type { Resolution } from '@/store/useSettingsStore'

export const VIDEO_CONSTRAINTS: Record<Resolution, MediaTrackConstraints> = {
  '720p': {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 30, max: 30 },
  },
  '1080p': {
    width: { ideal: 1920 },
    height: { ideal: 1080 },
    frameRate: { ideal: 30, max: 30 },
  },
}

const AUDIO_CONSTRAINTS: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
}

export interface MediaOptions {
  videoDeviceId?: string
  audioInputDeviceId?: string
  resolution?: Resolution
}

export async function getUserMedia(opts: MediaOptions = {}): Promise<MediaStream> {
  const video: MediaTrackConstraints = {
    ...VIDEO_CONSTRAINTS[opts.resolution ?? '720p'],
  }
  if (opts.videoDeviceId) video.deviceId = { exact: opts.videoDeviceId }

  const audio: MediaTrackConstraints = { ...AUDIO_CONSTRAINTS }
  if (opts.audioInputDeviceId) audio.deviceId = { exact: opts.audioInputDeviceId }

  return navigator.mediaDevices.getUserMedia({ video, audio })
}

export async function getScreenShareStream(): Promise<MediaStream> {
  return navigator.mediaDevices.getDisplayMedia({
    video: { frameRate: { ideal: 30, max: 30 } },
    audio: false,
  })
}

export function stopStream(stream: MediaStream | null): void {
  stream?.getTracks().forEach((t) => t.stop())
}

export async function fileToImageDataUrl(file: File, maxDim = 1280, quality = 0.82): Promise<string> {
  const dataUrl: string = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Could not load image'))
    image.src = dataUrl
  })

  const scale = Math.min(1, maxDim / Math.max(img.width, img.height))
  if (scale >= 1) return dataUrl

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return dataUrl
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', quality)
}
