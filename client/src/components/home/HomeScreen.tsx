import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { AlertCircle, Check, ClipboardPaste, Link2, Phone, Video } from 'lucide-react'
import { useCallStore } from '@/store/useCallStore'
import { copyText, formatRoomCodeInput, getInvitedRoomCode } from '@/services/room'
import { cn } from '@/utils/cn'

export default function HomeScreen() {
  const createRoom = useCallStore((s) => s.createRoom)
  const joinRoom = useCallStore((s) => s.joinRoom)
  const error = useCallStore((s) => s.error)
  const dismissError = useCallStore((s) => s.dismissError)

  const [code, setCode] = useState('')
  const [copied, setCopied] = useState(false)
  const [creating, setCreating] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const creatingRef = useRef(false)

  useEffect(() => {
    const invited = getInvitedRoomCode()
    if (invited) setCode(invited)
  }, [])

  const formatted = formatRoomCodeInput(code)
  const canJoin = formatted.length === 9

  async function handleCreate() {
    if (creatingRef.current) return
    creatingRef.current = true
    setCreating(true)
    try {
      await createRoom()
    } finally {
      creatingRef.current = false
    }
  }

  async function handleJoin() {
    if (!canJoin) {
      inputRef.current?.focus()
      return
    }
    await joinRoom(formatted)
  }

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText()
      setCode(formatRoomCodeInput(text))
    } catch {
      inputRef.current?.focus()
    }
  }

  async function handleCopyInvite() {
    const invited = getInvitedRoomCode()
    if (!invited) return
    const ok = await copyText(formatRoomCodeInput(invited))
    if (ok) {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }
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
          <motion.button
            whileTap={{ scale: 0.97 }}
            whileHover={{ scale: 1.01 }}
            onClick={handleCreate}
            disabled={creating}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand text-lg font-semibold text-white shadow-float transition-opacity disabled:opacity-60"
          >
            {creating ? (
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            ) : (
              <Video size={22} />
            )}
            Create a Room
          </motion.button>

          <div className="flex items-center gap-3 text-xs uppercase tracking-widest text-muted">
            <span className="h-px flex-1 bg-line" />
            or join with a code
            <span className="h-px flex-1 bg-line" />
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <input
                  ref={inputRef}
                  value={formatted}
                  onChange={(e) => setCode(formatRoomCodeInput(e.target.value))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleJoin()
                  }}
                  placeholder="XXXX-XXXX"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  inputMode="text"
                  aria-label="Room code"
                  className="h-12 w-full rounded-xl border border-line bg-elevated px-4 text-center font-mono text-lg tracking-[0.3em] text-ink outline-none transition-shadow placeholder:text-muted/60 focus:ring-2 focus:ring-brand"
                />
              </div>
              <button
                onClick={handlePaste}
                aria-label="Paste room code"
                title="Paste room code"
                className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-elevated text-muted transition-colors hover:text-ink"
              >
                <ClipboardPaste size={20} />
              </button>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleJoin}
              disabled={!canJoin}
              className={cn(
                'flex h-12 w-full items-center justify-center gap-2 rounded-xl font-semibold transition-all',
                canJoin
                  ? 'bg-brand text-white shadow-float'
                  : 'cursor-not-allowed bg-elevated text-muted',
              )}
            >
              <Phone size={18} />
              Join Call
            </motion.button>
            <p className="text-center text-xs text-muted">
              Press <kbd className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[10px]">Enter</kbd> to join
            </p>
          </div>
        </div>

        <button
          onClick={handleCopyInvite}
          disabled={!getInvitedRoomCode()}
          className={cn(
            'flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors',
            getInvitedRoomCode()
              ? 'text-brand hover:bg-brand/10'
              : 'cursor-not-allowed text-muted/50',
          )}
        >
          {copied ? <Check size={16} /> : <Link2 size={16} />}
          {copied ? 'Invite link copied!' : 'Copy invite link'}
        </button>
      </motion.main>
    </div>
  )
}
