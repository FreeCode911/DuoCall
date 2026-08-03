import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Link2 } from 'lucide-react'
import { useCallStore } from '@/store/useCallStore'
import { buildInviteUrl, copyText } from '@/services/room'
import { CallTimer } from './CallTimer'
import { NetworkIndicator } from './NetworkIndicator'

export function CallHeader() {
  const roomCode = useCallStore((s) => s.roomCode)
  const phase = useCallStore((s) => s.phase)
  const [copied, setCopied] = useState(false)

  async function copyInvite() {
    if (!roomCode) return
    const ok = await copyText(buildInviteUrl(roomCode))
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <motion.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-4 pb-2 pt-[max(env(safe-area-inset-top),0.75rem)]"
    >
      <div className="pointer-events-auto flex items-center gap-2">
        <button
          onClick={() => void copyInvite()}
          title="Copy invite link"
          aria-label="Copy invite link"
          className="flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 text-white backdrop-blur-md transition-colors hover:bg-black/60"
        >
          {copied ? <Check size={14} className="text-success" /> : <Link2 size={14} />}
          <span className="font-mono text-sm tracking-widest">{roomCode ?? '••••-••••'}</span>
        </button>
      </div>

      <div className="pointer-events-none absolute left-1/2 hidden -translate-x-1/2 sm:block">
        <CallTimer />
      </div>

      <div className="pointer-events-auto flex items-center gap-2">
        {phase === 'in-call' && <NetworkIndicator />}
      </div>
    </motion.header>
  )
}
