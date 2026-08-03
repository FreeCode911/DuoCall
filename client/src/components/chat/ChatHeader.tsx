import { MessageSquare, X } from 'lucide-react'

interface ChatHeaderProps {
  onClose: () => void
}

export function ChatHeader({ onClose }: ChatHeaderProps) {
  return (
    <div className="flex items-center gap-3 border-b border-line px-4 py-3">
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-white">
        <MessageSquare size={16} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink">Call chat</p>
        <p className="truncate text-xs text-muted">Messages arrive even while the video is focused</p>
      </div>
      <button
        onClick={onClose}
        aria-label="Close chat"
        className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-elevated hover:text-ink"
      >
        <X size={18} />
      </button>
    </div>
  )
}
