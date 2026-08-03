import { useState } from 'react'
import { Ban, Check, CheckCheck, MoreHorizontal } from 'lucide-react'
import type { ChatMessage } from '@duocall/shared'
import { useCallStore } from '@/store/useCallStore'
import { copyText } from '@/services/clipboard'
import { cn } from '@/utils/cn'

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export function MessageBubble({ message }: { message: ChatMessage }) {
  const myId = useCallStore((s) => s.myId)
  const deleteMessage = useCallStore((s) => s.deleteMessage)
  const [menuOpen, setMenuOpen] = useState(false)

  const mine = message.senderId === myId
  const seen = mine && message.readBy.length > 0

  async function copy() {
    if (message.text) await copyText(message.text)
    setMenuOpen(false)
  }

  function remove() {
    deleteMessage(message.id)
    setMenuOpen(false)
  }

  return (
    <div
      className={cn(
        'group relative flex items-end gap-1.5',
        mine ? 'justify-end' : 'justify-start',
      )}
    >
      <button
        onClick={() => setMenuOpen((o) => !o)}
        aria-label="Message options"
        className={cn(
          'mb-1 grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted transition-all',
          'opacity-100 md:opacity-0 md:group-hover:opacity-100',
          menuOpen && 'md:opacity-100 bg-elevated',
        )}
      >
        <MoreHorizontal size={15} />
      </button>

      <div
        className={cn(
          'relative max-w-[78%] overflow-hidden rounded-xl text-ink shadow-sm',
          mine ? 'rounded-tr-sm bg-bubbleOut' : 'rounded-tl-sm bg-bubbleIn',
          message.deleted && 'opacity-80',
        )}
      >
        {message.deleted ? (
          <div className="flex items-center gap-2 px-3 py-2 text-sm italic text-muted">
            <Ban size={14} />
            Message deleted
          </div>
        ) : (
          <>
            {message.image && (
              <img
                src={message.image}
                alt="Shared image"
                loading="lazy"
                className="max-h-64 w-full object-cover"
              />
            )}
            {message.text && (
              <p className="whitespace-pre-wrap break-words px-3 pt-2 text-sm leading-snug">
                {message.text}
              </p>
            )}
            <div className="flex items-center justify-end gap-1 px-2 pb-1.5 pt-1 text-[10px] text-muted">
              <span>{formatTime(message.timestamp)}</span>
              {mine &&
                (seen ? (
                  <CheckCheck size={13} className="text-brand" aria-label="Seen" />
                ) : (
                  <Check size={13} aria-label="Delivered" />
                ))}
            </div>
          </>
        )}
      </div>

      {menuOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
          <div className="absolute bottom-8 z-50 w-36 overflow-hidden rounded-xl bg-surface shadow-float ring-1 ring-line">
            <button
              onClick={() => void copy()}
              disabled={!message.text}
              className="w-full px-3 py-2 text-left text-sm text-ink transition-colors hover:bg-elevated disabled:text-muted"
            >
              Copy message
            </button>
            {mine && (
              <button
                onClick={remove}
                className="w-full px-3 py-2 text-left text-sm text-danger transition-colors hover:bg-danger/10"
              >
                Delete
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
