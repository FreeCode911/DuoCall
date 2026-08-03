import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { MessageCircle } from 'lucide-react'
import type { ChatMessage } from '@duocall/shared'
import { useCallStore } from '@/store/useCallStore'

export function MessageNotification() {
  const messages = useCallStore((s) => s.messages)
  const chatOpen = useCallStore((s) => s.chatOpen)
  const myId = useCallStore((s) => s.myId)
  const setChatOpen = useCallStore((s) => s.setChatOpen)

  const [visible, setVisible] = useState<ChatMessage | null>(null)
  const lastShownRef = useRef<string | null>(null)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    const last = messages[messages.length - 1]
    if (!last || last.senderId === myId || last.deleted) return
    if (last.id === lastShownRef.current) return
    lastShownRef.current = last.id
    if (!chatOpen) {
      setVisible(last)
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setVisible(null), 5000)
    }
  }, [messages, chatOpen, myId])

  useEffect(() => {
    if (chatOpen) setVisible(null)
  }, [chatOpen])

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  return (
    <AnimatePresence>
      {!chatOpen && visible && (
        <motion.button
          key="message-notification"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          onClick={() => {
            setChatOpen(true)
            setVisible(null)
          }}
          className="absolute bottom-24 left-3 z-30 flex max-w-[78%] items-center gap-3 rounded-2xl bg-surface p-3 pr-4 text-left shadow-bar ring-1 ring-line"
        >
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/15">
            <MessageCircle size={18} className="text-brand" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-ink">New message</p>
            <p className="truncate text-sm text-muted">
              {visible.image ? '📷 Image' : visible.text}
            </p>
          </div>
        </motion.button>
      )}
    </AnimatePresence>
  )
}
