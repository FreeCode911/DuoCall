import { motion } from 'framer-motion'
import { useCallStore } from '@/store/useCallStore'
import { ChatHeader } from './ChatHeader'
import { MessageList } from './MessageList'
import { ChatComposer } from './ChatComposer'

export function ChatBottomSheet() {
  const setChatOpen = useCallStore((s) => s.setChatOpen)
  const close = () => setChatOpen(false)

  return (
    <motion.div
      className="fixed inset-0 z-50"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="absolute inset-0 bg-black/50"
        onClick={close}
        aria-hidden
      />

      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'tween', duration: 0.3, ease: 'easeOut' }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={(_e: unknown, info: { offset: { y: number }; velocity: { y: number } }) => {
          if (info.offset.y > 120 || info.velocity.y > 500) close()
        }}
        className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-2xl bg-surface shadow-bar"
      >
        <div className="flex justify-center pb-1 pt-2">
          <div className="h-1 w-10 rounded-full bg-muted/40" />
        </div>
        <ChatHeader onClose={close} />
        <MessageList />
        <ChatComposer />
      </motion.div>
    </motion.div>
  )
}
