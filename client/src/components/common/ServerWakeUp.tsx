import { motion } from 'framer-motion'
import { Loader2, Server } from 'lucide-react'
import { cn } from '@/utils/cn'

export function ServerWakeUp() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className={cn(
        'fixed inset-0 z-50 flex flex-col items-center justify-center gap-6',
        'bg-base px-6 safe-top safe-bottom',
        'dark:bg-bg'
      )}
      role="alert"
      aria-live="polite"
    >
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        className="text-brand"
      >
        <Server className="h-16 w-16" strokeWidth={1.5} />
      </motion.div>

      <div className="text-center max-w-sm">
        <motion.h2
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="text-2xl font-semibold text-ink dark:text-text"
        >
          Waking up server…
        </motion.h2>
        <motion.p
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="mt-2 text-muted dark:text-muted"
        >
          The server is starting up. This may take 30&ndash;60 seconds on the free tier.
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="flex items-center gap-2 text-sm text-muted dark:text-muted"
      >
        <Loader2 className="h-5 w-5 animate-spin text-brand" strokeWidth={2} />
        <span>Checking server health&hellip;</span>
      </motion.div>
    </motion.div>
  )
}