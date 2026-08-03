import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Link2, Loader2, PhoneOff, WifiOff } from 'lucide-react'
import { useCallStore } from '@/store/useCallStore'
import { buildInviteUrl, copyText } from '@/services/room'

function ShareInviteButton() {
  const roomCode = useCallStore((s) => s.roomCode)
  const [copied, setCopied] = useState(false)

  const code = roomCode
  if (!code) return null

  async function handleCopy(inviteCode: string) {
    const ok = await copyText(buildInviteUrl(inviteCode))
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
  }

  return (
    <button
      onClick={() => void handleCopy(code)}
      className="flex items-center gap-2 rounded-xl bg-white/15 px-5 py-2.5 font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/25 active:scale-95"
    >
      {copied ? <Check size={18} className="text-success" /> : <Link2 size={18} />}
      {copied ? 'Link copied!' : 'Copy invite link'}
    </button>
  )
}

export function CallOverlay() {
  const phase = useCallStore((s) => s.phase)
  const isHost = useCallStore((s) => s.isHost)
  const peerId = useCallStore((s) => s.peerId)
  const roomCode = useCallStore((s) => s.roomCode)
  const hangUp = useCallStore((s) => s.hangUp)

  if (phase === 'in-call' || phase === 'idle') return null

  const waitingForPeer = peerId === null
  const statusText =
    phase === 'reconnecting'
      ? 'Reconnecting…'
      : waitingForPeer
        ? isHost
          ? 'Waiting for the other person…'
          : 'Joining room…'
        : 'Connecting…'

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-base/80 p-6 text-center backdrop-blur-md"
    >
      {phase === 'ended' ? (
        <>
          <div className="grid h-16 w-16 place-items-center rounded-full bg-danger/15">
            <PhoneOff size={30} className="text-danger" />
          </div>
          <p className="text-xl font-semibold text-ink">Call ended</p>
          <p className="text-sm text-muted">The other person left the call.</p>
          <button
            onClick={hangUp}
            className="mt-2 rounded-xl bg-brand px-6 py-2.5 font-semibold text-white shadow-float transition-transform active:scale-95"
          >
            Back to home
          </button>
        </>
      ) : (
        <>
          <div className="relative">
            <Loader2 size={44} className="animate-spin text-brand" />
          </div>
          <p className="text-lg font-semibold text-ink">{statusText}</p>
          {phase === 'reconnecting' && (
            <p className="flex items-center gap-2 text-sm text-muted">
              <WifiOff size={14} />
              Network connection lost
            </p>
          )}
          {roomCode && (
            <p className="rounded-full bg-black/40 px-4 py-1 font-mono text-sm tracking-widest text-white">
              {roomCode}
            </p>
          )}
          {waitingForPeer && <ShareInviteButton />}
          <p className="max-w-xs text-xs text-muted">
            Share this link so the other person can join your call.
          </p>
        </>
      )}
    </motion.div>
  )
}
