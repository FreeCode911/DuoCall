import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { AlertCircle, Phone, Video, Copy, Link2, Plus } from 'lucide-react'
import { useCallStore } from '@/store/useCallStore'
import { normalizeCallId, isValidCallId } from '@duocall/shared'
import { cn } from '@/utils/cn'

interface HomeScreenProps {
  onNavigateToCall: (callId: string) => void
}

export default function HomeScreen({ onNavigateToCall }: HomeScreenProps) {
  const connect = useCallStore((s) => s.connect)
  const error = useCallStore((s) => s.error)
  const dismissError = useCallStore((s) => s.dismissError)

  const [callId, setCallId] = useState('')
  const [connecting, setConnecting] = useState(false)
  const [copied, setCopied] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const connectingRef = useRef(false)

  const formatted = normalizeCallId(callId)
  const canConnect = isValidCallId(formatted)

  async function handleJoin() {
    if (connectingRef.current) return
    if (!canConnect) {
      inputRef.current?.focus()
      return
    }
    connectingRef.current = true
    setConnecting(true)
    try {
      await connect(formatted)
    } finally {
      connectingRef.current = false
    }
  }

  function handleCreate() {
    const newCallId = generateCallId()
    onNavigateToCall(newCallId)
  }

  function generateCallId(): string {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
    let id = ''
    for (let i = 0; i < 8; i++) {
      id += chars[Math.floor(Math.random() * chars.length)]
    }
    return id
  }

  async function handleCopyLink() {
    const url = `${window.location.origin}/?call=${encodeURIComponent(formatted)}`
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-base">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 30%, rgb(var(--color-brand)), transparent 55%), radial-gradient(circle at 80% 70%, rgb(var(--color-brand)), transparent 55%)',
        }}
      />

      <motion.main
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 flex w-full max-w-md flex-col items-center gap-6 px-6 py-10"
      >
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.1, type: 'spring', stiffness: 220, damping: 18 }}
          className="grid h-20 w-20 place-items-center rounded-[24px] bg-brand text-white shadow-float"
        >
          <Video size={38} strokeWidth={1.8} />
        </motion.div>

        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-ink">DuoCall</h1>
          <p className="mt-1 text-sm text-muted">Private video calls for two — no account needed.</p>
        </div>

        {error ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex w-full items-start gap-3 rounded-xl bg-danger/10 p-3 text-sm text-ink"
            role="alert"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-danger" />
            <span className="flex-1">{error}</span>
            <button
              onClick={dismissError}
              aria-label="Dismiss error"
              className="rounded p-1 text-muted transition-colors hover:text-ink"
            >
              ×
            </button>
          </motion.div>
        ) : null}

        <div className="flex w-full flex-col gap-5 rounded-2xl bg-surface p-5 shadow-float ring-1 ring-line">
          <div className="flex flex-col gap-3">
            <div className="relative flex-1">
              <input
                ref={inputRef}
                value={formatted}
                onChange={(e) => setCallId(normalizeCallId(e.target.value))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleJoin()
                }}
                placeholder="Enter a call ID"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                aria-label="Call ID"
                className="h-12 w-full rounded-xl border border-line bg-elevated px-4 text-center font-mono text-lg tracking-[0.1em] text-ink outline-none transition-shadow placeholder:font-sans placeholder:tracking-normal placeholder:text-muted/60 focus:ring-2 focus:ring-brand"
              />
            </div>

            <div className="flex gap-3">
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleCreate}
                className={cn(
                  'flex-1 flex h-12 items-center justify-center gap-2 rounded-xl font-semibold transition-all',
                  'bg-brand text-white shadow-float'
                )}
              >
                <Plus size={18} />
                Create Call
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleJoin}
                disabled={!canConnect || connecting}
                className={cn(
                  'flex-1 flex h-12 items-center justify-center gap-2 rounded-xl font-semibold transition-all',
                  canConnect
                    ? 'bg-brand text-white shadow-float'
                    : 'cursor-not-allowed bg-elevated text-muted',
                )}
              >
                {connecting ? (
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                ) : (
                  <Phone size={18} />
                )}
                Join Call
              </motion.button>
            </div>
          </div>

          <p className="text-center text-xs text-muted">
            Enter a custom ID or create a new call to get a shareable link.
          </p>

          {formatted && canConnect && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleCopyLink}
              className={cn(
                'flex w-full items-center justify-center gap-2 rounded-xl py-2 text-sm font-medium transition-all',
                'bg-elevated text-ink hover:bg-line',
              )}
            >
              {copied ? (
                <>
                  <Copy size={16} className="text-brand" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Link2 size={16} />
                  <span>Copy Invite Link</span>
                </>
              )}
            </motion.button>
          )}
        </div>
      </motion.main>
    </div>
  )
}
