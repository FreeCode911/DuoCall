import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Send, Smile } from 'lucide-react'
import { useCallStore } from '@/store/useCallStore'
import { fileToImageDataUrl } from '@/services/media'
import { EmojiPicker } from './EmojiPicker'

export function ChatComposer() {
  const sendMessage = useCallStore((s) => s.sendMessage)
  const startTyping = useCallStore((s) => s.startTyping)
  const stopTyping = useCallStore((s) => s.stopTyping)
  const peerTyping = useCallStore((s) => s.peerTyping)

  const [text, setText] = useState('')
  const [showEmoji, setShowEmoji] = useState(false)
  const [sendingImage, setSendingImage] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const typingTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (typingTimer.current) clearTimeout(typingTimer.current)
    }
  }, [])

  function handleChange(value: string) {
    setText(value)
    startTyping()
    if (typingTimer.current) clearTimeout(typingTimer.current)
    typingTimer.current = window.setTimeout(() => stopTyping(), 1200)
  }

  function resize() {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`
  }

  function send() {
    const value = text.trim()
    if (!value) return
    sendMessage(value)
    setText('')
    stopTyping()
    requestAnimationFrame(() => {
      if (textareaRef.current) textareaRef.current.style.height = 'auto'
    })
  }

  async function handleFile(file: File | undefined) {
    if (!file || !file.type.startsWith('image/')) return
    try {
      setSendingImage(true)
      const url = await fileToImageDataUrl(file)
      sendMessage('', url)
    } catch {
      /* ignore unsupported image */
    } finally {
      setSendingImage(false)
    }
  }

  function pickEmoji(emoji: string) {
    setText((t) => t + emoji)
    startTyping()
    textareaRef.current?.focus()
  }

  const canSend = text.trim().length > 0

  return (
    <div className="safe-bottom border-t border-line bg-surface px-3 py-2">
      {peerTyping && (
        <div className="animate-pulse-soft pb-1 text-xs text-brand">typing…</div>
      )}
      <div className="flex items-end gap-2">
        <button
          type="button"
          onClick={() => setShowEmoji((o) => !o)}
          aria-label="Toggle emoji picker"
          title="Emoji"
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors ${
            showEmoji ? 'bg-brand text-white' : 'text-muted hover:bg-elevated hover:text-ink'
          }`}
        >
          <Smile size={20} />
        </button>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          aria-label="Share an image"
          title="Share image"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-ink"
        >
          <ImagePlus size={20} />
        </button>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            void handleFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />

        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send()
            }
          }}
          onFocus={resize}
          placeholder="Message"
          aria-label="Message"
          className="max-h-32 min-h-10 flex-1 resize-none rounded-2xl border border-line bg-elevated px-4 py-2.5 text-sm text-ink outline-none transition-shadow focus:ring-2 focus:ring-brand"
        />

        <button
          type="button"
          onClick={send}
          disabled={!canSend && !sendingImage}
          aria-label="Send message"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand text-white transition-all disabled:opacity-40"
        >
          {sendingImage ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : (
            <Send size={18} />
          )}
        </button>
      </div>

      {showEmoji && <EmojiPicker onPick={pickEmoji} />}
    </div>
  )
}
