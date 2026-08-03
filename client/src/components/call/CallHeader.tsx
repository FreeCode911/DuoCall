import { motion } from 'framer-motion'
import { useCallStore } from '@/store/useCallStore'
import { CallTimer } from './CallTimer'
import { NetworkIndicator } from './NetworkIndicator'

export function CallHeader() {
  const phase = useCallStore((s) => s.phase)

  return (
    <motion.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-4 pb-2 pt-[max(env(safe-area-inset-top),0.75rem)]"
    >
      <div className="pointer-events-none absolute left-1/2 hidden -translate-x-1/2 sm:block">
        <CallTimer />
      </div>

      <div className="pointer-events-auto ml-auto flex items-center gap-2">
        {phase === 'in-call' && <NetworkIndicator />}
      </div>
    </motion.header>
  )
}
