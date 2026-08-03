import { useEffect, useState } from 'react'
import { useCallStore } from '@/store/useCallStore'

function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function CallTimer() {
  const callStartedAt = useCallStore((s) => s.callStartedAt)
  const phase = useCallStore((s) => s.phase)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (phase !== 'in-call' || !callStartedAt) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [phase, callStartedAt])

  if (!callStartedAt || phase !== 'in-call') return null

  return (
    <span className="rounded-full bg-black/40 px-3 py-1 font-mono text-sm tabular-nums text-white backdrop-blur-md">
      {formatElapsed(now - callStartedAt)}
    </span>
  )
}
