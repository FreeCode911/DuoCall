import { motion } from 'framer-motion'
import { useCallStore } from '@/store/useCallStore'
import { ChatHeader } from './ChatHeader'
import { MessageList } from './MessageList'
import { ChatComposer } from './ChatComposer'

export function ChatPanel() {
  const setChatOpen = useCallStore((s) => s.setChatOpen)

  return (
    <motion.aside
      initial={{ x: 380 }}
      animate={{ x: 0 }}
      exit={{ x: 380 }}
      transition={{ type: 'tween', duration: 0.26, ease: 'easeOut' }}
      className="relative z-30 flex h-full w-[380px] shrink-0 flex-col border-l border-line bg-surface"
    >
      <ChatHeader onClose={() => setChatOpen(false)} />
      <MessageList />
      <ChatComposer />
    </motion.aside>
  )
}
