import { motion } from 'framer-motion'
import type { ReactNode, ButtonHTMLAttributes } from 'react'
import { cn } from '@/utils/cn'

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label: string
  children: ReactNode
  active?: boolean
  danger?: boolean
  variant?: 'solid' | 'ghost'
}

export function IconButton({
  label,
  children,
  active = false,
  danger = false,
  variant = 'solid',
  className,
  ...rest
}: IconButtonProps) {
  const styles = danger
    ? 'bg-danger text-white'
    : active
      ? 'bg-brand text-white'
      : variant === 'ghost'
        ? 'bg-black/40 text-white backdrop-blur-md'
        : 'bg-elevated text-ink shadow-float'

  return (
    <motion.button
      whileTap={{ scale: 0.88 }}
      whileHover={{ scale: 1.06 }}
      aria-label={label}
      title={label}
      className={cn(
        'grid h-12 w-12 shrink-0 place-items-center rounded-full transition-colors',
        styles,
        className,
      )}
      {...rest}
    >
      {children}
    </motion.button>
  )
}
