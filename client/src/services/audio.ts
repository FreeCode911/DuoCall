let ctx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(frequency: number, duration: number, delay = 0, type: OscillatorType = 'sine', volume = 0.09): void {
  const audio = getCtx()
  if (!audio) return
  const start = audio.currentTime + delay
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  osc.type = type
  osc.frequency.value = frequency
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.connect(gain)
  gain.connect(audio.destination)
  osc.start(start)
  osc.stop(start + duration + 0.05)
}

export const sounds = {
  joined(): void {
    tone(660, 0.16, 0)
    tone(880, 0.22, 0.13)
  },
  left(): void {
    tone(660, 0.16, 0)
    tone(520, 0.24, 0.14)
  },
  message(): void {
    tone(440, 0.1, 0, 'sine', 0.05)
  },
  connect(): void {
    tone(523, 0.12, 0, 'triangle', 0.06)
    tone(784, 0.16, 0.1, 'triangle', 0.06)
  },
  ended(): void {
    tone(392, 0.2, 0)
    tone(330, 0.24, 0.18)
    tone(262, 0.3, 0.4)
  },
}

export function vibrate(pattern: number | number[]): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern)
    } catch {
      /* unsupported */
    }
  }
}
