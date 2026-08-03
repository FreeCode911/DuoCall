const EMOJIS = [
  '😀', '😂', '😍', '😘', '😎', '🤔', '😅', '😭',
  '😴', '🤗', '😇', '🙂', '🥰', '😉', '😊', '🤩',
  '😜', '🤪', '😡', '😱', '🥳', '🤯', '😳', '🙃',
  '😬', '🤝', '👍', '👎', '👏', '🙌', '👋', '✌️',
  '🤞', '💪', '❤️', '💔', '🔥', '✨', '🎉', '✅',
  '❌', '⚠️', '🔒', '📞', '🎥', '🎤', '☕', '🍕',
]

interface EmojiPickerProps {
  onPick: (emoji: string) => void
}

export function EmojiPicker({ onPick }: EmojiPickerProps) {
  return (
    <div className="mt-2 grid max-h-40 grid-cols-8 gap-1 overflow-y-auto rounded-xl bg-elevated p-2">
      {EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onPick(emoji)}
          aria-label={`Emoji ${emoji}`}
          className="grid h-8 w-8 place-items-center rounded-lg text-lg transition-transform hover:scale-125"
        >
          {emoji}
        </button>
      ))}
    </div>
  )
}
